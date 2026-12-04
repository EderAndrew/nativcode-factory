// Regras do levantamento do servidor (spec 005, T047; research §16).
//
// O script roda como root num servidor que já tem outro sistema em produção: precisa ser
// só leitura e nunca imprimir variáveis de ambiente (o `pm2 jlist` traz as de cada
// processo). A execução de verdade é conferida num Ubuntu 24.04 (validation.md, T047);
// aqui ficam as regras que não podem regredir.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const texto = fs.readFileSync(path.join(import.meta.dirname, "levantamento.sh"), "utf8");
/** Linhas de código, sem comentários. */
const codigo = texto
  .split("\n")
  .filter((linha) => !/^\s*#/.test(linha))
  .join("\n");

test("bash estrito e só como root", () => {
  assert.match(texto, /^#!\/usr\/bin\/env bash\n/);
  assert.match(codigo, /^set -euo pipefail$/m);
  assert.match(codigo, /EUID/);
});

test("só leitura: nada grava em arquivo nem muda serviços", () => {
  // Sem as strings entre aspas (mensagens e o filtro em JavaScript), sobram os comandos.
  const comandos = codigo.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  // Redirecionamento só para /dev/null ou entre descritores (2>&1).
  for (const achado of comandos.matchAll(/\d?>>?\s*([^\s&|;)]+)/g)) {
    assert.ok(/^(\/dev\/null|&\d)$/.test(achado[1]) || achado[0].startsWith(">&"), `grava em ${achado[1]}`);
  }
  assert.doesNotMatch(comandos, /\b(rm|mv|cp|install|tee|mkdir|touch|chmod|chown|ln|sed -i)\s/);
  assert.doesNotMatch(comandos, /\bsystemctl\s+(?!--failed)/, "systemctl só com --failed");
  assert.doesNotMatch(comandos, /\bnginx\s+-s\b/);
  assert.doesNotMatch(comandos, /\bcertbot\s+(?!certificates|--version)/, "certbot só lê");
  assert.doesNotMatch(comandos, /\bjlist\b[^\n]*?\b(start|restart|reload|stop|delete|kill|save|resurrect|update)\b/);
});

test("pm2: só jlist, só com o daemon no ar e sem variáveis de ambiente", () => {
  assert.match(codigo, /"\$pm2" jlist/);
  // Toda saída do jlist passa pelo filtro (a lista crua traz o ambiente de cada processo).
  const chamadas = [...codigo.matchAll(/"\$pm2" jlist/g)];
  for (const chamada of chamadas) {
    assert.match(codigo.slice(chamada.index), /^"\$pm2" jlist[^\n|]*\|\s*\n?\s*"\$node_do_daemon" -e "\$FILTRO"/, "jlist sem o filtro");
  }
  assert.match(codigo, /kill -0/, "não chama o pm2 com o daemon parado (o pm2 iniciaria um)");
  // O filtro imprime só nome, estado, reinícios e memória.
  assert.match(codigo, /\.name/);
  assert.match(codigo, /pm2_env\.status/);
  assert.match(codigo, /pm2_env\.restart_time/);
  assert.match(codigo, /monit\.memory/);
  assert.doesNotMatch(codigo, /\b(printenv|env\s*$|pm2_env\s*\)|JSON\.stringify\(p\b)/m);
});

test("seções pedidas pelo research §16 e pelo contracts/publicar.md", () => {
  for (const trecho of [
    "/etc/os-release",
    "nginx -v",
    "certbot --version",
    "ss -ltnp",
    "sshd -T",
    "permituserenvironment",
    "acceptenv",
    "nginx -T",
    "sha256sum",
    "server_name",
    "certbot certificates",
    "df -h",
    "free -m",
    "systemctl --failed",
  ]) {
    assert.ok(codigo.includes(trecho), `falta ${trecho}`);
  }
});
