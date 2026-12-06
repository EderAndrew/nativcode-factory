#!/usr/bin/env bash
# Visitas do ReciboJá por dia (spec 006, SC-017; research §17; contracts/publicacao.md).
#
# Só leitura: lê /var/log/nginx/reciboja/visitas.log e os rotacionados (inclusive .gz) e
# imprime "AAAA-MM-DD total", contando GET em / com status 200 e robô 0. O registro não
# tem IP, user agent nem consulta (infra/nginx/reciboja.nativcode.com.br.conf). Conta
# carregamentos da página inicial, não pessoas nem recibos gerados.
#
# Uso (os registros são 0640 www-data:adm):
#   sudo bash visitas-reciboja.sh          # todo o histórico disponível
#   sudo bash visitas-reciboja.sh 30       # só os últimos 30 dias, contando hoje
#
# VISITAS_PASTA troca a pasta dos registros (testes).
set -euo pipefail

uso() {
  echo "uso: visitas-reciboja.sh [dias]  (dias: inteiro positivo)" >&2
  exit 2
}

[ "$#" -le 1 ] || uso
dias="${1:-}"
if [ -n "$dias" ] && ! [[ "$dias" =~ ^[1-9][0-9]{0,4}$ ]]; then uso; fi

pasta="${VISITAS_PASTA:-/var/log/nginx/reciboja}"

# Data UTC (AAAA-MM-DD) de um instante em segundos: GNU date (servidor) ou BSD (macOS).
data_utc() { date -u -d "@$1" +%F 2>/dev/null || date -u -r "$1" +%F; }

desde=""
if [ -n "$dias" ]; then
  desde="$(data_utc "$(($(date -u +%s) - (dias - 1) * 86400))")"
fi

printf '# visitas ReciboJá (GET / 200, sem robôs) — gerado em %s\n' "$(date -u +%Y-%m-%dT%H:%MZ)"

shopt -s nullglob
for arquivo in "$pasta"/visitas.log "$pasta"/visitas.log.*; do
  # O atual pode não existir (nenhuma visita desde a última rotação).
  [ -f "$arquivo" ] || continue
  case "$arquivo" in
    *.gz) gzip -dc -- "$arquivo" ;;
    *) cat -- "$arquivo" ;;
  esac
done | awk -v desde="$desde" '
  $2 == "GET" && $3 == "/" && $4 == "200" && $5 == "0" {
    dia = substr($1, 1, 10)
    if (desde == "" || dia >= desde) total[dia]++
  }
  END { for (dia in total) print dia, total[dia] }
' | sort
