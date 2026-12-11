#!/usr/bin/env bash
# Visitas por dia de uma unidade com registro sem IP: ReciboJá, OrçaPro, PrintCost ou
# LucroMarket (spec 006, SC-017; spec 007, SC-017; spec 008, SC-017; spec 009, SC-014;
# research §17; contracts/publicacao.md).
#
# Só leitura: lê /var/log/nginx/<unidade>/visitas.log e os rotacionados (inclusive .gz) e
# imprime "AAAA-MM-DD total", contando GET em / com status 200 e robô 0. O registro não
# tem IP, user agent nem consulta (infra/nginx/<unidade>.nativcode.com.br.conf). Conta
# carregamentos da página inicial, não pessoas nem documentos gerados.
#
# PrintCost (spec 008) e LucroMarket (spec 009): também contam GET /uso/calculo com status 204 e robô 0 (o sinal
# que o app manda uma vez por sessão, no primeiro resultado) e imprime
# "AAAA-MM-DD visitas calculos", inclusive os dias com só uma das duas. As outras
# unidades continuam com duas colunas.
#
# Uso (os registros são 0640 www-data:adm):
#   sudo bash visitas.sh reciboja          # todo o histórico disponível
#   sudo bash visitas.sh orcapro 30        # só os últimos 30 dias, contando hoje
#   sudo bash visitas.sh printcost 7       # visitas e cálculos dos últimos 7 dias
#   sudo bash visitas.sh lucromarket 7     # idem, no LucroMarket
#
# A unidade vem de uma lista fechada: qualquer outro valor encerra com o uso e código 2.
# VISITAS_PASTA troca a pasta dos registros (testes).
set -euo pipefail

uso() {
  echo "uso: visitas.sh <reciboja|orcapro|printcost|lucromarket> [dias]  (dias: inteiro positivo)" >&2
  exit 2
}

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then uso; fi
unidade="$1"
case "$unidade" in
  reciboja) nome="ReciboJá" ;;
  orcapro) nome="OrçaPro" ;;
  printcost) nome="PrintCost" ;;
  lucromarket) nome="LucroMarket" ;;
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

gerado="$(date -u +%Y-%m-%dT%H:%MZ)"
calculos=0
if [ "$unidade" = printcost ] || [ "$unidade" = lucromarket ]; then
  calculos=1
  printf '# visitas %s (GET / 200 e GET /uso/calculo 204, sem robôs) — gerado em %s\n' "$nome" "$gerado"
  printf '# data visitas calculos\n'
else
  printf '# visitas %s (GET / 200, sem robôs) — gerado em %s\n' "$nome" "$gerado"
fi

shopt -s nullglob
for arquivo in "$pasta"/visitas.log "$pasta"/visitas.log.*; do
  # O atual pode não existir (nenhuma visita desde a última rotação).
  [ -f "$arquivo" ] || continue
  case "$arquivo" in
    *.gz) gzip -dc -- "$arquivo" ;;
    *) cat -- "$arquivo" ;;
  esac
done | awk -v desde="$desde" -v calculos="$calculos" '
  $2 != "GET" || $5 != "0" { next }
  { dia = substr($1, 1, 10) }
  desde != "" && dia < desde { next }
  $3 == "/" && $4 == "200" { visitas[dia]++; dias[dia] = 1 }
  calculos && $3 == "/uso/calculo" && $4 == "204" { feitos[dia]++; dias[dia] = 1 }
  END {
    for (dia in dias) {
      if (calculos) print dia, visitas[dia] + 0, feitos[dia] + 0
      else print dia, visitas[dia]
    }
  }
' | sort
