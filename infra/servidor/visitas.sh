#!/usr/bin/env bash
# Visitas por dia de uma unidade com registro sem IP: ReciboJá ou OrçaPro (spec 006,
# SC-017; spec 007, SC-017; research §17; contracts/publicacao.md).
#
# Só leitura: lê /var/log/nginx/<unidade>/visitas.log e os rotacionados (inclusive .gz) e
# imprime "AAAA-MM-DD total", contando GET em / com status 200 e robô 0. O registro não
# tem IP, user agent nem consulta (infra/nginx/<unidade>.nativcode.com.br.conf). Conta
# carregamentos da página inicial, não pessoas nem documentos gerados.
#
# Uso (os registros são 0640 www-data:adm):
#   sudo bash visitas.sh reciboja          # todo o histórico disponível
#   sudo bash visitas.sh orcapro 30        # só os últimos 30 dias, contando hoje
#
# A unidade vem de uma lista fechada: qualquer outro valor encerra com o uso e código 2.
# VISITAS_PASTA troca a pasta dos registros (testes).
set -euo pipefail

uso() {
  echo "uso: visitas.sh <reciboja|orcapro> [dias]  (dias: inteiro positivo)" >&2
  exit 2
}

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then uso; fi
unidade="$1"
case "$unidade" in
  reciboja) nome="ReciboJá" ;;
  orcapro) nome="OrçaPro" ;;
  *) uso ;;
esac
dias=""
if [ "$#" -eq 2 ]; then
  dias="$2"
  [[ "$dias" =~ ^[1-9][0-9]{0,4}$ ]] || uso
fi

pasta="${VISITAS_PASTA:-/var/log/nginx/$unidade}"

# Data UTC (AAAA-MM-DD) de um instante em segundos: GNU date (servidor) ou BSD (macOS).
data_utc() { date -u -d "@$1" +%F 2>/dev/null || date -u -r "$1" +%F; }

desde=""
if [ -n "$dias" ]; then
  desde="$(data_utc "$(($(date -u +%s) - (dias - 1) * 86400))")"
fi

printf '# visitas %s (GET / 200, sem robôs) — gerado em %s\n' "$nome" "$(date -u +%Y-%m-%dT%H:%MZ)"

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
