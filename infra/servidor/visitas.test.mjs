// Métrica de visitas sem IP do ReciboJá e do OrçaPro (spec 006, T061; spec 007, T076;
// research §17; contracts/publicacao.md).
//
// Um script de contagem para as duas unidades (só leitura, como o levantamento, com a
// unidade de uma lista fechada) e, por unidade, o arquivo do Nginx (o formato de log nunca
// grava IP, user agent, referer nem consulta) e o logrotate. A contagem roda de verdade
// sobre logs de exemplo (inclusive rotacionados em .gz), apontando o script para uma
// pasta temporária com VISITAS_PASTA.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";

const SCRIPT = path.join(import.meta.dirname, "visitas.sh");

/** Lista fechada de unidades com registro de visitas, com o nome do cabeçalho. */
const UNIDADES = [
  { unidade: "reciboja", nome: "ReciboJá" },
  { unidade: "orcapro", nome: "OrçaPro" },
];

const nginxDe = (unidade) => path.join(import.meta.dirname, "..", "nginx", `${unidade}.nativcode.com.br.conf`);
const logrotateDe = (unidade) => path.join(import.meta.dirname, `logrotate-${unidade}`);

const ler = (arquivo) => fs.readFileSync(arquivo, "utf8");

/**
 * Caminho do registro de visitas: numa subpasta, fora do `/var/log/nginx/*.log` do
 * logrotate do pacote do Nginx. Direto em /var/log/nginx/, as duas regras pegavam o mesmo
 * arquivo e o logrotate pulava a do Nginx inteira ("duplicate log entry"; spec 006, T067).
 */
const registroDe = (unidade) => `/var/log/nginx/${unidade}/visitas.log`;
const regex = (texto) => texto.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Linhas de código, sem comentários. */
const semComentarios = (texto) =>
  texto
    .split("\n")
    .filter((linha) => !/^\s*#/.test(linha))
    .join("\n");

// --------------------------------------------------------------------- script ---

test("script: bash estrito", () => {
  const texto = ler(SCRIPT);
  assert.match(texto, /^#!\/usr\/bin\/env bash\n/);
  assert.match(semComentarios(texto), /^set -euo pipefail$/m);
});

test("script: só leitura (mesmas regras do levantamento)", () => {
  const codigo = semComentarios(ler(SCRIPT));
  // Sem as strings entre aspas (mensagens e o programa awk), sobram os comandos.
  const comandos = codigo.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  for (const achado of comandos.matchAll(/\d?>>?\s*([^\s&|;)]+)/g)) {
    assert.ok(/^(\/dev\/null|&\d)$/.test(achado[1]) || achado[0].startsWith(">&"), `grava em ${achado[1]}`);
  }
  assert.doesNotMatch(comandos, /\b(rm|mv|cp|install|tee|mkdir|touch|chmod|chown|ln|sed -i|truncate|logrotate)\s/);
  assert.doesNotMatch(comandos, /\bsystemctl\b/);
  assert.doesNotMatch(comandos, /\bnginx\b/);
  assert.doesNotMatch(comandos, /\bgzip\b(?![^\n]*-(dc|cd)\b)/, "gzip só para descompactar na saída padrão");
});

const hoje = new Date();
/** Data UTC (AAAA-MM-DD) de `dias` atrás. */
const diaAtras = (dias) => new Date(hoje.getTime() - dias * 86_400_000).toISOString().slice(0, 10);
const linha = (data, metodo, uri, status, robo, hora = "12:00:00") => `${data}T${hora}+00:00 ${metodo} ${uri} ${status} ${robo}`;

function pastaDeLogs(t) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "visitas-"));
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
  const d2 = diaAtras(2);
  const d1 = diaAtras(1);
  const d0 = diaAtras(0);
  // Rotacionado e comprimido (o mais antigo).
  fs.writeFileSync(
    path.join(pasta, "visitas.log.2.gz"),
    gzipSync(
      `${[
        linha(d2, "GET", "/", 200, 0),
        linha(d2, "GET", "/", 200, 0, "23:59:59"),
        linha(d2, "GET", "/", 200, 1), // robô
        linha(d2, "HEAD", "/", 200, 0), // não é GET
      ].join("\n")}\n`,
    ),
  );
  // Rotacionado sem compressão (delaycompress).
  fs.writeFileSync(
    path.join(pasta, "visitas.log.1"),
    `${[
      linha(d1, "GET", "/", 200, 0),
      linha(d1, "GET", "/", 304, 0), // não é 200
      linha(d1, "GET", "/privacidade/", 200, 0), // outra página
      linha(d1, "GET", "/_next/static/a.js", 200, 0),
    ].join("\n")}\n`,
  );
  // Atual.
  fs.writeFileSync(
    path.join(pasta, "visitas.log"),
    `${[
      linha(d1, "GET", "/", 200, 0, "23:00:00"),
      linha(d0, "GET", "/", 200, 0),
      linha(d0, "GET", "/", 200, 0),
      linha(d0, "GET", "/", 200, 0),
      linha(d0, "GET", "/", 404, 0),
      linha(d0, "POST", "/", 200, 0),
      "", // linha vazia
    ].join("\n")}\n`,
  );
  // Outro log na mesma pasta: ignorado.
  fs.writeFileSync(path.join(pasta, "access.log"), `${linha(d0, "GET", "/", 200, 0)}\n`);
  // O nome antigo do ReciboJá (antes da subpasta): ignorado.
  fs.writeFileSync(path.join(pasta, "reciboja-visitas.log"), `${linha(d0, "GET", "/", 200, 0)}\n`);
  return { pasta, d2, d1, d0 };
}

function contar(pasta, ...args) {
  return spawnSync("bash", [SCRIPT, ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, VISITAS_PASTA: pasta },
  });
}

/** Linhas de contagem (sem o cabeçalho). */
const contagens = (saida) => saida.split("\n").filter((l) => l !== "" && !l.startsWith("#"));

test("o script antigo, só do ReciboJá, saiu (substituído por visitas.sh)", () => {
  assert.ok(!fs.existsSync(path.join(import.meta.dirname, "visitas-reciboja.sh")));
});

test("unidade ausente ou fora da lista fechada → código 2 com o uso, nada contado", (t) => {
  const { pasta } = pastaDeLogs(t);
  for (const args of [[], [""], ["site"], ["precifica"], ["Reciboja"], ["../reciboja"], ["orcapro;id"], ["7"], ["7", "orcapro"]]) {
    const r = contar(pasta, ...args);
    assert.equal(r.status, 2, `${JSON.stringify(args)}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /uso: visitas\.sh <reciboja\|orcapro> \[dias\]/);
    assert.deepEqual(contagens(r.stdout), []);
  }
});

for (const { unidade, nome } of UNIDADES) {
  const NGINX = nginxDe(unidade);
  const LOGROTATE = logrotateDe(unidade);
  const REGISTRO = registroDe(unidade);
  const dominio = `${unidade}.nativcode.com.br`;

  test(`${unidade}: conta GET / 200 com robô 0, por data, em logs atuais e rotacionados (inclusive .gz)`, (t) => {
    const { pasta, d2, d1, d0 } = pastaDeLogs(t);
    const r = contar(pasta, unidade);
    assert.equal(r.status, 0, r.stderr);
    assert.match(
      r.stdout,
      new RegExp(`^# visitas ${nome} \\(GET \\/ 200, sem robôs\\) — gerado em \\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}Z\\n`),
    );
    assert.deepEqual(contagens(r.stdout), [`${d2} 2`, `${d1} 2`, `${d0} 3`]);
  });

  test(`${unidade}: [dias] só os últimos N dias, contando hoje`, (t) => {
    const { pasta, d1, d0 } = pastaDeLogs(t);
    const r = contar(pasta, unidade, "2");
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(contagens(r.stdout), [`${d1} 2`, `${d0} 3`]);
    assert.deepEqual(contagens(contar(pasta, unidade, "1").stdout), [`${d0} 3`]);
  });

  test(`${unidade}: sem logs, só o cabeçalho, código 0`, (t) => {
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "visitas-"));
    t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
    const r = contar(pasta, unidade);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(contagens(r.stdout), []);
  });

  test(`${unidade}: dias inválidos → código 2, nada contado`, (t) => {
    const { pasta } = pastaDeLogs(t);
    for (const args of [["0"], ["-1"], ["abc"], ["1", "2"], ["1;id"], [""], ["123456"]]) {
      const r = contar(pasta, unidade, ...args);
      assert.equal(r.status, 2, `${args.join(" ")}: ${r.stdout}${r.stderr}`);
      assert.deepEqual(contagens(r.stdout), []);
    }
  });

  // -------------------------------------------------------------------- Nginx ---

  test(`${unidade} Nginx: map do robô e log_format do contrato, sem IP, user agent, referer nem consulta`, () => {
    const codigo = semComentarios(ler(NGINX));
    assert.match(codigo, new RegExp(`^map \\$http_user_agent \\$${unidade}_robo \\{$`, "m"));
    assert.match(codigo, /nativcode-smoke/, "o smoke não conta como visita");
    const formatos = [...codigo.matchAll(/^\s*log_format\s[^;]*;/gm)].map((m) => m[0]);
    assert.deepEqual(
      formatos.map((f) => f.replace(/\s+/g, " ").trim()),
      [`log_format ${unidade}_visitas '$time_iso8601 $request_method $uri $status $${unidade}_robo';`],
    );
    for (const variavel of ["$remote_addr", "$http_x_forwarded_for", "$http_referer", "$args", "$query_string", "$request_uri", "$request ", "$http_user_agent"]) {
      assert.ok(!formatos.join("\n").includes(variavel), `log_format com ${variavel}`);
    }
    // O user agent só aparece no map (nunca é gravado).
    const usos = [...codigo.matchAll(/\$http_user_agent/g)];
    assert.equal(usos.length, 1, "$http_user_agent fora do map");
    assert.doesNotMatch(codigo, /\$remote_addr|\$http_referer|\$http_x_forwarded_for|\$args\b/);
  });

  test(`${unidade} Nginx: todo server define o próprio access_log (nunca herda o combined, que grava IP)`, () => {
    const codigo = semComentarios(ler(NGINX));
    const servers = codigo.split(/^server \{$/m).slice(1);
    assert.equal(servers.length, 2, "um server 80 e um 443");
    for (const server of servers) assert.match(server, /^\s*access_log\s/m);
    const [http, https] = servers;
    assert.match(http, /listen 80;/);
    assert.match(http, /^\s*access_log off;$/m);
    assert.match(http, new RegExp(`return 301 https:\\/\\/${regex(dominio)}\\$request_uri;`));
    assert.match(http, /location \^~ \/\.well-known\/acme-challenge\//);
    assert.match(https, /listen 443 ssl;/);
    assert.match(https, new RegExp(`^\\s*access_log ${regex(REGISTRO)} ${unidade}_visitas;$`, "m"));
    assert.equal([...codigo.matchAll(/access_log/g)].length, 2);
  });

  test(`${unidade} Nginx: raiz, 404 do app, cabeçalhos em cada location e cache como o Precifica`, () => {
    const codigo = semComentarios(ler(NGINX));
    assert.match(codigo, new RegExp(`root \\/srv\\/nativcode\\/${unidade}\\/current;`));
    assert.match(codigo, new RegExp(`server_name ${regex(dominio)};`));
    assert.match(codigo, /error_page 404 \/404\.html;/);
    assert.match(codigo, /try_files \$uri \$uri\.html \$uri\/ =404;/);
    assert.match(codigo, new RegExp(`ssl_certificate \\/etc\\/letsencrypt\\/live\\/${regex(dominio)}\\/fullchain\\.pem;`));
    assert.doesNotMatch(codigo, /server_name[^;]*www/, "sem www");
    const locations = [...codigo.matchAll(/^\s*location [^{]*\{([^}]*)\}/gm)];
    assert.ok(locations.length >= 4);
    for (const [bloco, corpo] of locations) {
      if (bloco.includes("acme-challenge")) continue;
      assert.match(corpo, /include snippets\/nativcode-cabecalhos\.conf;/, bloco.split("\n")[0]);
    }
    assert.match(codigo, /add_header Cache-Control "no-cache" always;/);
    assert.match(codigo, /add_header Cache-Control "public, max-age=31536000, immutable" always;/);
    assert.match(codigo, /\|ttf\|/, "a fonte do PDF tem cache de arquivo estático");
  });

  test(`${unidade} Nginx: autocontido, sem citar a outra unidade`, () => {
    const codigo = semComentarios(ler(NGINX));
    for (const { unidade: outra } of UNIDADES.filter((u) => u.unidade !== unidade)) {
      assert.ok(!codigo.includes(outra), `cita ${outra}`);
    }
  });

  // ---------------------------------------------------------------- logrotate ---

  test(`${unidade} logrotate: semanal, 53 rotações, comprimido, reabre o Nginx só se nginx -t passar`, () => {
    const codigo = semComentarios(ler(LOGROTATE));
    assert.match(codigo, new RegExp(`^${regex(REGISTRO)} \\{$`, "m"));
    for (const diretiva of ["weekly", "rotate 53", "compress", "delaycompress", "missingok", "notifempty", "create 0640 www-data adm", "postrotate", "endscript"]) {
      assert.match(codigo, new RegExp(`^\\s*${diretiva}$`, "m"), diretiva);
    }
    assert.match(codigo, /nginx -t[^\n]*&&[^\n]*nginx -s reopen/);
  });

  test(`${unidade}: registro numa subpasta, fora do /var/log/nginx/*.log do pacote do Nginx`, () => {
    assert.notEqual(path.posix.dirname(REGISTRO), "/var/log/nginx");
    assert.ok(REGISTRO.startsWith("/var/log/nginx/"), "junto dos outros registros do Nginx");
    // Nenhum dos arquivos da unidade cita o caminho antigo do ReciboJá.
    for (const arquivo of [NGINX, LOGROTATE]) assert.ok(!ler(arquivo).includes(`${unidade}-visitas.log`), arquivo);
  });
}

test("script: lê /var/log/nginx/<unidade>/visitas.log e os rotacionados por padrão", () => {
  const codigo = semComentarios(ler(SCRIPT));
  assert.match(codigo, /VISITAS_PASTA:-\/var\/log\/nginx\/\$unidade\}/);
  assert.match(codigo, /"\$pasta"\/visitas\.log "\$pasta"\/visitas\.log\.\*/);
  assert.ok(!ler(SCRIPT).includes("reciboja-visitas.log"));
});
