#!/usr/bin/env bash
# Levantamento do servidor, antes e depois da preparação (spec 005, T047; research §16).
#
# Só leitura: não grava arquivos, não inicia nem reinicia nada. O único efeito colateral
# é o log que o próprio certbot grava em /var/log/letsencrypt. Não imprime variáveis de
# ambiente nem segredos (do `pm2 jlist` saem só nome, estado, reinícios e memória).
#
# Uso, como root, guardando a saída FORA do repositório:
#   sudo bash levantamento.sh > ~/levantamento-antes.txt
#   sudo bash levantamento.sh > ~/levantamento-depois.txt
#   diff ~/levantamento-antes.txt ~/levantamento-depois.txt
#
# Para o pm2 de outra conta que não esteja ao lado do Node do daemon, informe o caminho:
#   sudo PM2_BIN=/caminho/do/pm2 bash levantamento.sh
set -euo pipefail

if [ "${EUID}" -ne 0 ]; then
  echo "levantamento: rode como root (sudo bash levantamento.sh)" >&2
  exit 2
fi

secao() { printf '\n## %s\n' "$1"; }
existe() { command -v "$1" >/dev/null 2>&1; }

# Primeira linha da versão de um programa, ou "(ausente)".
versao() {
  local nome=$1
  shift
  if existe "$1"; then
    printf '%s: %s\n' "$nome" "$("$@" 2>&1 | head -n 1 || true)"
  else
    printf '%s: (ausente)\n' "$nome"
  fi
}

# pm2 que fala com o daemon de uma conta: o da nativcode, PM2_BIN, o que está ao lado do
# Node do daemon ou o do PATH do root.
pm2_de() {
  local usuario=$1 node_do_daemon=$2
  if [ "$usuario" = nativcode ] && [ -x /opt/nativcode/pm2/bin/pm2 ]; then
    echo /opt/nativcode/pm2/bin/pm2
  elif [ -n "${PM2_BIN:-}" ]; then
    echo "$PM2_BIN"
  elif [ -x "$(dirname "$node_do_daemon")/pm2" ]; then
    echo "$(dirname "$node_do_daemon")/pm2"
  elif existe pm2; then
    command -v pm2
  fi
}

# Filtro do `pm2 jlist`: uma linha por processo, sem variáveis de ambiente.
FILTRO='
const texto = require("node:fs").readFileSync(0, "utf8");
const inicio = texto.indexOf("[");
if (inicio < 0) { console.log("(saída do pm2 sem lista)"); process.exit(0); }
const lista = JSON.parse(texto.slice(inicio, texto.lastIndexOf("]") + 1));
lista.sort(function (a, b) { return a.name.localeCompare(b.name); });
if (lista.length === 0) console.log("(nenhum processo)");
for (const p of lista) {
  const mb = Math.round((p.monit.memory || 0) / 1048576);
  console.log(p.name + " " + p.pm2_env.status + " reinícios=" + p.pm2_env.restart_time + " memória=" + mb + "MB");
}
'

echo "# levantamento — $(date -u +%Y-%m-%dT%H:%M:%SZ)"

secao "Versões"
(
  # shellcheck disable=SC1091
  . /etc/os-release
  echo "SO: ${PRETTY_NAME:-?}"
)
echo "kernel: $(uname -r)"
versao "node (sistema)" node -v
versao "nginx" nginx -v
versao "certbot" certbot --version

secao "Portas em escuta (ss -ltnp; sem pid)"
ss -ltnpH | awk '{ print $4, $6 }' | sed -E 's/,pid=[0-9]+,fd=[0-9]+//g' | sort -u ||
  echo "(ss falhou)"

secao "pm2 (contas com ~/.pm2)"
while IFS=: read -r usuario _ _ _ _ casa _; do
  [ -d "$casa/.pm2" ] || continue
  echo "### $usuario"
  pid=$(cat "$casa/.pm2/pm2.pid" 2>/dev/null || true)
  # Com o daemon parado, qualquer comando do pm2 iniciaria um: não chamar.
  if [ -z "$pid" ] || ! kill -0 "$pid" 2>/dev/null; then
    echo "(daemon parado)"
    continue
  fi
  node_do_daemon=$(readlink -f "/proc/$pid/exe" 2>/dev/null || true)
  case "$(basename "${node_do_daemon:-?}")" in
    node*) ;;
    *)
      echo "(o processo de pm2.pid não é um Node: ${node_do_daemon:-?})"
      continue
      ;;
  esac
  pm2=$(pm2_de "$usuario" "$node_do_daemon")
  if [ -z "$pm2" ]; then
    echo "(pm2 não encontrado; informe PM2_BIN)"
    continue
  fi
  runuser -u "$usuario" -- env HOME="$casa" PM2_HOME="$casa/.pm2" \
    PATH="$(dirname "$node_do_daemon"):/usr/bin:/bin" "$pm2" jlist 2>/dev/null |
    "$node_do_daemon" -e "$FILTRO" || echo "(pm2 jlist falhou)"
done < <(getent passwd)

secao "sshd (contracts/publicar.md)"
sshd -T 2>/dev/null | grep -Ei '^(permituserenvironment|acceptenv) ' | sort ||
  echo "(sshd -T falhou)"

secao "Nginx"
if existe nginx; then
  conf=$(nginx -T 2>/dev/null) || conf=""
  if [ -z "$conf" ]; then
    echo "(nginx -T falhou)"
  else
    echo "nginx -T sha256: $(printf '%s\n' "$conf" | sha256sum | cut -d ' ' -f 1)"
    echo "server_name:"
    printf '%s\n' "$conf" | grep -E '^\s*server_name\s' |
      sed -E 's/^\s*server_name\s+//; s/;.*$//' | tr -s ' \t' '\n' | grep -v '^$' |
      sort -u | sed 's/^/  /' || echo "  (nenhum)"
  fi
else
  echo "(ausente)"
fi

secao "Certificados (certbot certificates)"
if existe certbot; then
  certbot certificates 2>/dev/null | grep -E 'Certificate Name:|Domains:|Expiry Date:' |
    sed -E 's/^\s+//' || echo "(nenhum certificado ou certbot falhou)"
else
  echo "(ausente)"
fi

secao "Disco (df -h)"
df -h -x tmpfs -x devtmpfs -x overlay 2>/dev/null || df -h

secao "Memória (free -m)"
free -m

secao "Unidades com falha (systemctl --failed)"
falhas=$(systemctl --failed --no-legend --plain 2>/dev/null) || falhas="(não foi possível listar)"
echo "${falhas:-(nenhuma)}"
