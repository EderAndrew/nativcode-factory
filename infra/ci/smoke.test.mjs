// Testes de infra/ci/smoke.mjs (spec 005, T020; research §12; contracts/cabecalhos.md).
//
// Um servidor HTTPS local faz o papel de produção, com um certificado gerado pelo
// `openssl` para `localhost` e aceito pelo smoke via NODE_EXTRA_CA_CERTS (como uma
// cadeia válida em produção). Bases dos endereços, relógio, tentativas e intervalo são
// injetados por variáveis SMOKE_*.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";

const SCRIPT = path.join(import.meta.dirname, "smoke.mjs");
const DIA = 24 * 60 * 60 * 1000;
const VALIDADE_DIAS = 30;

let pasta;
let chave;
let certificado;

before(() => {
  pasta = fs.mkdtempSync(path.join(os.tmpdir(), "smoke-"));
  chave = path.join(pasta, "chave.pem");
  certificado = path.join(pasta, "cert.pem");
  const r = spawnSync(
    "openssl",
    [
      "req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes",
      "-keyout", chave, "-out", certificado, "-days", String(VALIDADE_DIAS),
      "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost",
    ],
    { encoding: "utf8" },
  );
  assert.equal(r.status, 0, `openssl: ${r.stderr}`);
});

after(() => fs.rmSync(pasta, { recursive: true, force: true }));

const html = (corpo) => ({ status: 200, tipo: "text/html; charset=utf-8", corpo });

/** Respostas de produção que passam no smoke, por caminho. */
function producao() {
  return {
    "/": html("<title>NativCode — Problemas reais. Soluções simples.</title> Precifica"),
    "/privacidade/": html("<title>Política de privacidade — NativCode</title>"),
    "/api/contato/saude": { status: 200, tipo: "application/json; charset=utf-8", corpo: '{"ok":true}' },
  };
}

/** Página 404 do próprio app (o Nginx serve /404.html com status 404). */
const naoEncontrada = (corpo) => ({ ...html(corpo), status: 404 });

/**
 * Sobe o servidor HTTPS local. `rotas` mapeia caminho → resposta (ou função que recebe o
 * número do pedido àquele caminho); caminhos /nao-existe-* usam `rotas["404"]`.
 */
async function servidor(t, rotas) {
  const pedidos = [];
  const srv = https.createServer(
    { key: fs.readFileSync(chave), cert: fs.readFileSync(certificado) },
    (req, res) => {
      const caminho = req.url.split("?")[0];
      pedidos.push(caminho);
      const chaveRota = caminho.startsWith("/nao-existe-") ? "404" : caminho;
      let resposta = rotas[chaveRota];
      if (typeof resposta === "function") resposta = resposta(pedidos.filter((p) => p === caminho).length);
      resposta ??= { status: 404, tipo: "text/html", corpo: "<center>nginx</center>" };
      res.writeHead(resposta.status, { "Content-Type": resposta.tipo });
      res.end(resposta.corpo);
    },
  );
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  t.after(() => new Promise((ok) => srv.close(ok)));
  return { base: `https://localhost:${srv.address().port}`, pedidos };
}

function smoke(unidade, base, env = {}) {
  return new Promise((ok) => {
    const filho = spawn(process.execPath, [SCRIPT, unidade], {
      env: {
        PATH: process.env.PATH,
        NODE_EXTRA_CA_CERTS: certificado,
        SMOKE_BASE_SITE: base,
        SMOKE_BASE_WWW: base,
        SMOKE_BASE_PRECIFICA: base,
        SMOKE_INTERVALO_MS: "10",
        ...env,
      },
    });
    let saida = "";
    filho.stdout.on("data", (d) => (saida += d));
    filho.stderr.on("data", (d) => (saida += d));
    filho.on("close", (status) => ok({ status, saida }));
  });
}

test("site: páginas, 404 do app e certificado conferidos → 0", async (t) => {
  const { base, pedidos } = await servidor(t, {
    ...producao(),
    404: naoEncontrada("<title>Página não encontrada — NativCode</title>"),
  });
  const r = await smoke("site", base);
  assert.equal(r.status, 0, r.saida);
  assert.ok(pedidos.includes("/"));
  assert.ok(pedidos.includes("/privacidade/"));
  assert.ok(pedidos.some((p) => p.startsWith("/nao-existe-")));
  assert.match(r.saida, /certificado/);
  assert.match(r.saida, /smoke site: ok/);
});

test("site: texto esperado ausente → falha depois de 3 tentativas", async (t) => {
  const rotas = { ...producao(), 404: naoEncontrada("Página não encontrada") };
  rotas["/privacidade/"] = html("<title>Outra coisa</title>");
  const { base, pedidos } = await servidor(t, rotas);
  const r = await smoke("site", base);
  assert.equal(r.status, 1, r.saida);
  assert.equal(pedidos.filter((p) => p === "/privacidade/").length, 3);
  assert.match(r.saida, /Política de privacidade/);
  assert.match(r.saida, /3 tentativas/);
});

test("site: Content-Type errado → falha", async (t) => {
  const rotas = { ...producao(), 404: naoEncontrada("Página não encontrada") };
  rotas["/"] = { ...rotas["/"], tipo: "text/plain" };
  const { base } = await servidor(t, rotas);
  const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /text\/html/);
});

test("site: endereço inexistente com 200 (ou 404 genérico do Nginx) → falha", async (t) => {
  for (const resposta of [html("Página não encontrada"), naoEncontrada("<center>nginx</center>")]) {
    const { base } = await servidor(t, { ...producao(), 404: resposta });
    const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
  }
});

test("precifica: página inicial e 404 do app → 0", async (t) => {
  const { base, pedidos } = await servidor(t, {
    "/": html("<title>Precifica — calcule o preço de venda do seu produto</title>"),
    404: naoEncontrada("<title>Precifica — calcule</title><title>404: This page could not be found.</title>"),
  });
  const r = await smoke("precifica", base);
  assert.equal(r.status, 0, r.saida);
  assert.ok(pedidos.some((p) => p.startsWith("/nao-existe-")));
  assert.ok(!pedidos.includes("/privacidade/"), "não confere páginas do site");
});

test("precifica: 404 genérico do Nginx → falha", async (t) => {
  const { base } = await servidor(t, { "/": html("Precifica") });
  const r = await smoke("precifica", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
});

test("site-api: GET /api/contato/saude = 200 → 0; outro status → falha", async (t) => {
  const ok = await servidor(t, producao());
  const r1 = await smoke("site-api", ok.base);
  assert.equal(r1.status, 0, r1.saida);
  assert.deepEqual([...new Set(ok.pedidos)], ["/api/contato/saude"]);

  const fora = await servidor(t, { "/api/contato/saude": { status: 502, tipo: "text/html", corpo: "Bad Gateway" } });
  const r2 = await smoke("site-api", fora.base, { SMOKE_TENTATIVAS: "2" });
  assert.equal(r2.status, 1, r2.saida);
  assert.match(r2.saida, /502/);
});

test("SMOKE_FALHAR=<unidade>: procura um texto inexistente e falha só para aquela unidade", async (t) => {
  const { base } = await servidor(t, {
    ...producao(),
    "/": html("<title>NativCode — Problemas reais.</title> Precifica"),
    404: naoEncontrada("<title>Página não encontrada — NativCode</title> Precifica"),
  });
  const env = { SMOKE_FALHAR: "precifica", SMOKE_TENTATIVAS: "1" };

  const falha = await smoke("precifica", base, env);
  assert.equal(falha.status, 1, falha.saida);
  assert.match(falha.saida, /SMOKE_FALHAR/);

  // As outras unidades não são afetadas pela variável.
  for (const unidade of ["site", "site-api"]) {
    const r = await smoke(unidade, base, env);
    assert.equal(r.status, 0, `${unidade}: ${r.saida}`);
  }
  // Vazia: nenhuma unidade falha.
  const vazia = await smoke("precifica", base, { SMOKE_FALHAR: "", SMOKE_TENTATIVAS: "1" });
  assert.equal(vazia.status, 0, vazia.saida);
});

test("tentativas: falha nas duas primeiras e passa na terceira → 0", async (t) => {
  const { base, pedidos } = await servidor(t, {
    "/api/contato/saude": (n) =>
      n < 3 ? { status: 502, tipo: "text/html", corpo: "" } : producao()["/api/contato/saude"],
  });
  const r = await smoke("site-api", base);
  assert.equal(r.status, 0, r.saida);
  assert.equal(pedidos.length, 3);
});

test("tentativas e intervalo configuráveis", async (t) => {
  const { base, pedidos } = await servidor(t, {});
  const inicio = Date.now();
  const r = await smoke("site-api", base, { SMOKE_TENTATIVAS: "2", SMOKE_INTERVALO_MS: "300" });
  assert.equal(r.status, 1, r.saida);
  assert.equal(pedidos.length, 2);
  assert.ok(Date.now() - inicio >= 300, "esperou o intervalo entre as tentativas");
});

test("certificado com menos de 14 dias até o vencimento (relógio injetado) → falha com a data", async (t) => {
  const { base } = await servidor(t, producao());
  const agora = new Date(Date.now() + (VALIDADE_DIAS - 10) * DIA).toISOString();
  const r = await smoke("site-api", base, { SMOKE_AGORA: agora, SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /certificado/);
  assert.match(r.saida, /\d{4}-\d{2}-\d{2}/);
});

test("certificado com 14 dias ou mais → passa", async (t) => {
  const { base } = await servidor(t, producao());
  const agora = new Date(Date.now() + (VALIDADE_DIAS - 15) * DIA).toISOString();
  const r = await smoke("site-api", base, { SMOKE_AGORA: agora });
  assert.equal(r.status, 0, r.saida);
});

test("certificado sem cadeia válida → falha", async (t) => {
  const { base } = await servidor(t, producao());
  const r = await smoke("site-api", base, { NODE_EXTRA_CA_CERTS: "", SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /certificado/);
});

test("unidade inválida ou argumento a mais → código 2", async (t) => {
  const { base, pedidos } = await servidor(t, producao());
  for (const args of [[], ["outra"], ["site", "x"]]) {
    const r = await new Promise((ok) => {
      const filho = spawn(process.execPath, [SCRIPT, ...args], { env: { PATH: process.env.PATH, SMOKE_BASE_SITE: base } });
      filho.on("close", (status) => ok({ status }));
    });
    assert.equal(r.status, 2, args.join(" "));
  }
  assert.equal(pedidos.length, 0);
});

test("a saída não contém segredos do ambiente", async (t) => {
  const { base } = await servidor(t, {});
  const segredo = "segredo-de-teste-9f3a";
  const r = await smoke("site-api", base, {
    SMOKE_TENTATIVAS: "1",
    DEPLOY_SSH_KEY: segredo,
    DEPLOY_HOST: segredo,
    DEPLOY_KNOWN_HOSTS: segredo,
  });
  assert.equal(r.status, 1);
  assert.ok(!r.saida.includes(segredo));
});
