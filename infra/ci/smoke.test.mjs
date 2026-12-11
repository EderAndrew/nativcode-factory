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
import http from "node:http";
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

/** <meta> de CSP como a do build (csp-estatica): logo depois do charset. */
const META_CSP =
  `<meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-abc='; form-action 'self'"/>`;

const html = (corpo) => ({
  status: 200,
  tipo: "text/html; charset=utf-8",
  corpo: `<!DOCTYPE html><html><head>${META_CSP}<script src="/_next/static/chunks/a.js" async=""></script></head><body>${corpo}</body></html>`,
});

/** Cabeçalhos de contracts/cabecalhos.md "Cabeçalhos em toda resposta" (Nginx). */
const CABECALHOS = {
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

/** Respostas de produção que passam no smoke, por caminho. */
function producao() {
  return {
    "/": html("<title>NativCode — Problemas reais. Soluções simples.</title> Precifica"),
    "/privacidade/": html("<title>Política de privacidade — NativCode</title>"),
    "/api/contato/saude": {
      status: 200,
      tipo: "application/json; charset=utf-8",
      corpo: '{"ok":true}',
      cabecalhos: { "Cache-Control": "no-store" },
    },
  };
}

/** Página 404 do próprio app (o Nginx serve /404.html com status 404). */
const naoEncontrada = (corpo) => ({ ...html(corpo), status: 404 });

/** Base HTTPS → base HTTP do mesmo servidor de teste (redirecionamentos de "Endereços"). */
const HTTP_DE = new Map();

/**
 * Sobe o servidor HTTPS local (e um HTTP que só redireciona, no papel da porta 80).
 * `rotas` mapeia caminho → resposta (ou função que recebe o número do pedido àquele
 * caminho e o método); caminhos /nao-existe-* usam `rotas["404"]`; /_next/static/* é um arquivo
 * imutável; /smoke-* (endereço www ou http) responde 301 para a base HTTPS.
 * `opcoes.cabecalhos` muda os cabeçalhos de toda resposta HTTPS (valor null tira);
 * `opcoes.estatico` e `opcoes.redirecionar` trocam essas respostas.
 */
async function servidor(t, rotas, opcoes = {}) {
  const pedidos = [];
  /** User-Agent de cada pedido (HTTPS e HTTP), na ordem. */
  const agentes = [];
  let base = "";
  const cabecalhos = (proprios = {}, cache) => {
    const todos = { ...CABECALHOS, "Cache-Control": cache, ...opcoes.cabecalhos, ...proprios };
    return Object.fromEntries(Object.entries(todos).filter(([, v]) => v !== null && v !== undefined));
  };
  const redirecionar = (req, res) => {
    const resposta = opcoes.redirecionar?.(req.url) ?? { status: 301, location: `${base}${req.url}` };
    res.writeHead(resposta.status, resposta.location ? { Location: resposta.location } : {});
    res.end();
  };
  const srv = https.createServer(
    { key: fs.readFileSync(chave), cert: fs.readFileSync(certificado) },
    (req, res) => {
      const caminho = req.url.split("?")[0];
      // GET fica só com o caminho; outros métodos levam o nome na frente ("POST /uso/calculo").
      pedidos.push(req.method === "GET" ? caminho : `${req.method} ${caminho}`);
      agentes.push(req.headers["user-agent"] ?? "");
      if (caminho.startsWith("/smoke-")) return redirecionar(req, res);
      if (caminho.startsWith("/_next/static/")) {
        const estatico = opcoes.estatico ?? { "Cache-Control": "public, max-age=31536000, immutable" };
        res.writeHead(200, { "Content-Type": "application/javascript", ...cabecalhos(estatico) });
        return res.end("console.log(1)");
      }
      const chaveRota = caminho.startsWith("/nao-existe-") ? "404" : caminho;
      let resposta = rotas[chaveRota];
      if (typeof resposta === "function") resposta = resposta(pedidos.filter((p) => p === caminho).length, req.method);
      resposta ??= { status: 404, tipo: "text/html", corpo: "<center>nginx</center>" };
      const tipo = resposta.tipo ? { "Content-Type": resposta.tipo } : {};
      res.writeHead(resposta.status, { ...tipo, ...cabecalhos(resposta.cabecalhos, "no-cache") });
      res.end(resposta.corpo);
    },
  );
  const srvHttp = http.createServer((req, res) => {
    pedidos.push(`http:${req.url.split("?")[0]}`);
    agentes.push(req.headers["user-agent"] ?? "");
    redirecionar(req, res);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  await new Promise((ok) => srvHttp.listen(0, "127.0.0.1", ok));
  t.after(() => new Promise((ok) => srv.close(ok)));
  t.after(() => new Promise((ok) => srvHttp.close(ok)));
  base = `https://localhost:${srv.address().port}`;
  HTTP_DE.set(base, `http://localhost:${srvHttp.address().port}`);
  return { base, pedidos, agentes };
}

function smoke(unidade, base, env = {}) {
  const baseHttp = HTTP_DE.get(base) ?? "http://localhost:9";
  return new Promise((ok) => {
    const filho = spawn(process.execPath, [SCRIPT, unidade], {
      env: {
        PATH: process.env.PATH,
        NODE_EXTRA_CA_CERTS: certificado,
        SMOKE_BASE_SITE: base,
        SMOKE_BASE_WWW: base,
        SMOKE_BASE_PRECIFICA: base,
        SMOKE_BASE_RECIBOJA: base,
        SMOKE_BASE_ORCAPRO: base,
        SMOKE_BASE_PRINTCOST: base,
        SMOKE_BASE_LUCROMARKET: base,
        SMOKE_BASE_HTTP_SITE: baseHttp,
        SMOKE_BASE_HTTP_WWW: baseHttp,
        SMOKE_BASE_HTTP_PRECIFICA: baseHttp,
        SMOKE_BASE_HTTP_RECIBOJA: baseHttp,
        SMOKE_BASE_HTTP_ORCAPRO: baseHttp,
        SMOKE_BASE_HTTP_PRINTCOST: baseHttp,
        SMOKE_BASE_HTTP_LUCROMARKET: baseHttp,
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

/** Respostas do site que passam no smoke. */
const site = () => ({ ...producao(), 404: naoEncontrada("<title>Página não encontrada — NativCode</title>") });

test("site: cabeçalhos, cache, <meta> de CSP, arquivo estático e redirecionamentos → 0", async (t) => {
  const { base, pedidos } = await servidor(t, site());
  const r = await smoke("site", base);
  assert.equal(r.status, 0, r.saida);
  assert.ok(pedidos.some((p) => p.startsWith("/_next/static/")), "conferiu um arquivo estático");
  // http://nativcode, http://www e https://www.
  assert.equal(pedidos.filter((p) => p.startsWith("http:/smoke-")).length, 2);
  assert.equal(pedidos.filter((p) => p.startsWith("/smoke-")).length, 1);
  assert.match(r.saida, /cabeçalhos/);
  assert.match(r.saida, /redireciona/);
});

for (const [nome, cabecalho] of Object.entries(CABECALHOS)) {
  test(`site: sem ${nome} → falha`, async (t) => {
    const { base } = await servidor(t, site(), { cabecalhos: { [nome]: null } });
    const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, new RegExp(nome, "i"));
    assert.ok(cabecalho);
  });
}

test("site: cabeçalho com valor diferente do contrato → falha", async (t) => {
  const { base } = await servidor(t, site(), { cabecalhos: { "Strict-Transport-Security": "max-age=60" } });
  const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /strict-transport-security.*max-age=60/i);
});

test("site-api: valor repetido pelo serviço e pelo Nginx (nosniff, nosniff) é aceito", async (t) => {
  const rotas = producao();
  rotas["/api/contato/saude"].cabecalhos["X-Content-Type-Options"] = "nosniff, nosniff";
  const { base } = await servidor(t, rotas);
  const r = await smoke("site-api", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 0, r.saida);
});

test("site-api: sem os cabeçalhos de segurança → falha", async (t) => {
  const { base } = await servidor(t, producao(), { cabecalhos: { "X-Frame-Options": null } });
  const r = await smoke("site-api", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
});

test("site: HTML sem Cache-Control no-cache → falha", async (t) => {
  const rotas = site();
  rotas["/privacidade/"] = { ...rotas["/privacidade/"], cabecalhos: { "Cache-Control": "max-age=3600" } };
  const { base } = await servidor(t, rotas);
  const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /no-cache/);
});

test("site: arquivo de /_next/static/ sem cache imutável → falha", async (t) => {
  const { base } = await servidor(t, site(), { estatico: { "Cache-Control": "no-cache" } });
  const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /immutable/);
});

test("site: página sem a <meta> de CSP → falha", async (t) => {
  const rotas = site();
  rotas["/"] = { ...rotas["/"], corpo: rotas["/"].corpo.replace(/<meta http-equiv[^>]*>/, "") };
  const { base } = await servidor(t, rotas);
  const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /<meta> de CSP/);
});

test("site: <meta> de CSP com 'unsafe-inline' em scripts → falha", async (t) => {
  const rotas = site();
  rotas["/"] = { ...rotas["/"], corpo: rotas["/"].corpo.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'") };
  const { base } = await servidor(t, rotas);
  const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /unsafe-inline/);
});

test("site: redirecionamento ausente ou para outro endereço → falha", async (t) => {
  for (const redirecionar of [
    () => ({ status: 200 }),
    () => ({ status: 302, location: "https://localhost/" }),
    (url) => ({ status: 301, location: `https://outro.exemplo.test${url}` }),
  ]) {
    const { base } = await servidor(t, site(), { redirecionar });
    const r = await smoke("site", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, /redireciona/);
  }
});

test("precifica: confere o redirecionamento http:// e o arquivo estático", async (t) => {
  const { base, pedidos } = await servidor(t, {
    "/": html("<title>Precifica</title>"),
    404: naoEncontrada("<title>Página não encontrada — Precifica</title>"),
  });
  const r = await smoke("precifica", base);
  assert.equal(r.status, 0, r.saida);
  assert.equal(pedidos.filter((p) => p.startsWith("http:/smoke-")).length, 1);
  assert.equal(pedidos.filter((p) => p.startsWith("/smoke-")).length, 0, "sem www no Precifica");
  assert.ok(pedidos.some((p) => p.startsWith("/_next/static/")));
});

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

/** Respostas do ReciboJá que passam no smoke (spec 006, contracts/publicacao.md). */
const reciboja = () => ({
  "/": html("<title>ReciboJá — recibo em PDF</title><h1>Seu recibo pronto em segundos.</h1>"),
  "/privacidade/": html("<title>Privacidade — ReciboJá</title>"),
  "/termos/": html("<title>Termos de uso — ReciboJá</title>"),
  "/fontes/Inter-Regular.ttf": {
    status: 200,
    tipo: "font/ttf",
    corpo: "fonte",
    cabecalhos: { "Cache-Control": "public, max-age=86400" },
  },
  404: naoEncontrada("<title>Página não encontrada — ReciboJá</title>"),
});

test("reciboja: páginas, legais, 404 do app, fonte do PDF, estático, 301 e certificado → 0", async (t) => {
  const { base, pedidos } = await servidor(t, reciboja());
  const r = await smoke("reciboja", base);
  assert.equal(r.status, 0, r.saida);
  for (const caminho of ["/", "/privacidade/", "/termos/", "/fontes/Inter-Regular.ttf"]) {
    assert.ok(pedidos.includes(caminho), caminho);
  }
  assert.ok(pedidos.some((p) => p.startsWith("/nao-existe-")));
  assert.ok(pedidos.some((p) => p.startsWith("/_next/static/")));
  // Só http:// → https:// (sem www).
  assert.equal(pedidos.filter((p) => p.startsWith("http:/smoke-")).length, 1);
  assert.equal(pedidos.filter((p) => p.startsWith("/smoke-")).length, 0);
  assert.match(r.saida, /certificado/);
  assert.match(r.saida, /smoke reciboja: ok/);
});

for (const [descricao, mudar, esperado] of [
  ["sem o texto da página inicial", (r) => (r["/"] = html("<title>ReciboJá</title>")), /Seu recibo pronto em segundos/],
  ["sem /termos/", (r) => delete r["/termos/"], /termos/],
  ["sem /privacidade/", (r) => delete r["/privacidade/"], /privacidade/],
  ["sem a fonte do PDF", (r) => delete r["/fontes/Inter-Regular.ttf"], /Inter-Regular\.ttf/],
  ["404 genérico do Nginx", (r) => delete r["404"], /nao-existe-/],
]) {
  test(`reciboja: ${descricao} → falha`, async (t) => {
    const rotas = reciboja();
    mudar(rotas);
    const { base } = await servidor(t, rotas);
    const r = await smoke("reciboja", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, esperado);
  });
}

test("reciboja: http:// sem 301 para o mesmo caminho e consulta em https:// → falha", async (t) => {
  const { base } = await servidor(t, reciboja(), { redirecionar: () => ({ status: 301, location: "https://localhost/" }) });
  const r = await smoke("reciboja", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /redireciona/);
});

/** Respostas do OrçaPro que passam no smoke (spec 007, contracts/publicacao.md). */
const orcapro = () => ({
  "/": html("<title>OrçaPro — Orçamentos em PDF</title><h1>Orçamentos profissionais, sem complicação.</h1>"),
  "/privacidade/": html("<title>Política de Privacidade — OrçaPro</title>"),
  "/termos/": html("<title>Termos de uso — OrçaPro</title><h1>Termos de uso</h1>"),
  "/fontes/Inter-Regular.ttf": {
    status: 200,
    tipo: "font/ttf",
    corpo: "fonte",
    cabecalhos: { "Cache-Control": "public, max-age=86400" },
  },
  404: naoEncontrada("<title>Página não encontrada — OrçaPro</title>"),
});

test("orcapro: páginas, legais, 404 do app, fonte do PDF, estático, 301 e certificado → 0", async (t) => {
  const { base, pedidos } = await servidor(t, orcapro());
  const r = await smoke("orcapro", base);
  assert.equal(r.status, 0, r.saida);
  for (const caminho of ["/", "/privacidade/", "/termos/", "/fontes/Inter-Regular.ttf"]) {
    assert.ok(pedidos.includes(caminho), caminho);
  }
  assert.ok(pedidos.some((p) => p.startsWith("/nao-existe-")));
  assert.ok(pedidos.some((p) => p.startsWith("/_next/static/")));
  // Só http:// → https:// (sem www).
  assert.equal(pedidos.filter((p) => p.startsWith("http:/smoke-")).length, 1);
  assert.equal(pedidos.filter((p) => p.startsWith("/smoke-")).length, 0);
  assert.match(r.saida, /certificado/);
  assert.match(r.saida, /smoke orcapro: ok/);
});

for (const [descricao, mudar, esperado] of [
  [
    "sem o texto da página inicial",
    (r) => (r["/"] = html("<title>OrçaPro</title>")),
    /Orçamentos profissionais, sem complicação\./,
  ],
  ["sem /termos/", (r) => delete r["/termos/"], /termos/],
  ["/termos/ sem \"Termos de uso\"", (r) => (r["/termos/"] = html("<title>OrçaPro</title>")), /Termos de uso/],
  ["sem /privacidade/", (r) => delete r["/privacidade/"], /privacidade/],
  ["sem a fonte do PDF", (r) => delete r["/fontes/Inter-Regular.ttf"], /Inter-Regular\.ttf/],
  ["404 genérico do Nginx", (r) => delete r["404"], /nao-existe-/],
  ["404 do ReciboJá", (r) => (r["404"] = naoEncontrada("<title>Página não encontrada — ReciboJá</title>")), /OrçaPro/],
]) {
  test(`orcapro: ${descricao} → falha`, async (t) => {
    const rotas = orcapro();
    mudar(rotas);
    const { base } = await servidor(t, rotas);
    const r = await smoke("orcapro", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, esperado);
  });
}

test("orcapro: http:// sem 301 para o mesmo caminho e consulta em https:// → falha", async (t) => {
  const { base } = await servidor(t, orcapro(), { redirecionar: () => ({ status: 301, location: "https://localhost/" }) });
  const r = await smoke("orcapro", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /redireciona/);
});

/** Respostas do PrintCost que passam no smoke (spec 008, contracts/publicacao.md). */
const CANONICA_PRINTCOST = '<link rel="canonical" href="https://printcost.nativcode.com.br/"/>';
const sinal = (metodo) =>
  metodo === "GET"
    ? { status: 204, cabecalhos: { "Cache-Control": "no-store" } }
    : { status: 405, tipo: "text/html", corpo: "<center>405 Not Allowed</center>" };
const printcost = () => ({
  "/": html(`<title>PrintCost</title>${CANONICA_PRINTCOST}<h1>Quanto custa sua impressão 3D?</h1>`),
  "/uso/calculo": (_n, metodo) => sinal(metodo),
  404: naoEncontrada("<title>Página não encontrada — PrintCost</title>"),
});

test("printcost: página inicial, canônica, 404 do app, sinal (204 e POST 405), estático, 301 e certificado → 0", async (t) => {
  const { base, pedidos } = await servidor(t, printcost());
  const r = await smoke("printcost", base);
  assert.equal(r.status, 0, r.saida);
  for (const caminho of ["/", "/uso/calculo", "POST /uso/calculo"]) assert.ok(pedidos.includes(caminho), caminho);
  assert.ok(pedidos.some((p) => p.startsWith("/nao-existe-")));
  assert.ok(pedidos.some((p) => p.startsWith("/_next/static/")));
  // Sem páginas legais próprias nem fonte de PDF (contracts/publicacao.md).
  assert.ok(!pedidos.includes("/privacidade/") && !pedidos.includes("/fontes/Inter-Regular.ttf"));
  // Só http:// → https:// (sem www).
  assert.equal(pedidos.filter((p) => p.startsWith("http:/smoke-")).length, 1);
  assert.equal(pedidos.filter((p) => p.startsWith("/smoke-")).length, 0);
  assert.match(r.saida, /uso\/calculo 204/);
  assert.match(r.saida, /certificado/);
  assert.match(r.saida, /smoke printcost: ok/);
});

for (const [descricao, mudar, esperado] of [
  ["sem o texto da página inicial", (r) => (r["/"] = html(`<title>PrintCost</title>${CANONICA_PRINTCOST}`)), /Quanto custa sua impressão 3D\?/],
  ["sem a canônica", (r) => (r["/"] = html("<h1>Quanto custa sua impressão 3D?</h1>")), /canonical/],
  ["404 genérico do Nginx", (r) => delete r["404"], /nao-existe-/],
  ["404 do OrçaPro", (r) => (r["404"] = naoEncontrada("<title>Página não encontrada — OrçaPro</title>")), /PrintCost/],
  ["sem /uso/calculo (404 do app)", (r) => delete r["/uso/calculo"], /uso\/calculo: status 404, esperado 204/],
  ["/uso/calculo com 200 e corpo", (r) => (r["/uso/calculo"] = html("x")), /uso\/calculo: status 200, esperado 204/],
  [
    "/uso/calculo sem no-store",
    (r) => (r["/uso/calculo"] = (_n, m) => (m === "GET" ? { status: 204 } : sinal(m))),
    /uso\/calculo: Cache-Control "no-cache", esperado "no-store"/,
  ],
  [
    "/uso/calculo sem os cabeçalhos de segurança",
    (r) => (r["/uso/calculo"] = (_n, m) => (m === "GET" ? { status: 204, cabecalhos: { "Cache-Control": "no-store", "X-Frame-Options": null } } : sinal(m))),
    /uso\/calculo: cabeçalho x-frame-options ausente/,
  ],
  ["POST /uso/calculo aceito", (r) => (r["/uso/calculo"] = () => sinal("GET")), /POST .*uso\/calculo: status 204, esperado 405/],
]) {
  test(`printcost: ${descricao} → falha`, async (t) => {
    const rotas = printcost();
    mudar(rotas);
    const { base } = await servidor(t, rotas);
    const r = await smoke("printcost", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, esperado);
  });
}

test("printcost: http:// sem 301 para o mesmo caminho e consulta em https:// → falha", async (t) => {
  const { base } = await servidor(t, printcost(), { redirecionar: () => ({ status: 301, location: "https://localhost/" }) });
  const r = await smoke("printcost", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /redireciona/);
});

test("SMOKE_FALHAR=printcost: falha só o printcost", async (t) => {
  const { base } = await servidor(t, { ...producao(), ...printcost() });
  const env = { SMOKE_FALHAR: "printcost", SMOKE_TENTATIVAS: "1" };
  const falha = await smoke("printcost", base, env);
  assert.equal(falha.status, 1, falha.saida);
  assert.match(falha.saida, /SMOKE_FALHAR/);
  const outra = await smoke("site-api", base, env);
  assert.equal(outra.status, 0, outra.saida);
});

/** Respostas do LucroMarket que passam no smoke (spec 009, contracts/publicacao.md). */
const CANONICA_LUCROMARKET = '<link rel="canonical" href="https://lucromarket.nativcode.com.br/"/>';
const TEXTO_LUCROMARKET = "Descubra quanto realmente sobra de cada venda.";
const lucromarket = () => ({
  "/": html(`<title>LucroMarket</title>${CANONICA_LUCROMARKET}<h1>${TEXTO_LUCROMARKET}</h1>`),
  "/perguntas-frequentes/": html("<title>Perguntas frequentes — LucroMarket</title><h1>Perguntas frequentes</h1>"),
  "/privacidade/": html("<title>Privacidade — LucroMarket</title><h1>Privacidade</h1>"),
  "/termos/": html("<title>Termos de uso — LucroMarket</title><h1>Termos de uso</h1>"),
  "/uso/calculo": (_n, metodo) => sinal(metodo),
  404: naoEncontrada("<title>Página não encontrada — LucroMarket</title>"),
});

test("lucromarket: páginas, canônica, 404 do app, sinal (204 e POST 405), estático, 301 e certificado → 0", async (t) => {
  const { base, pedidos } = await servidor(t, lucromarket());
  const r = await smoke("lucromarket", base);
  assert.equal(r.status, 0, r.saida);
  for (const caminho of ["/", "/perguntas-frequentes/", "/privacidade/", "/termos/", "/uso/calculo", "POST /uso/calculo"]) {
    assert.ok(pedidos.includes(caminho), caminho);
  }
  assert.ok(pedidos.some((p) => p.startsWith("/nao-existe-")));
  assert.ok(pedidos.some((p) => p.startsWith("/_next/static/")));
  // Sem fonte de PDF (contracts/publicacao.md).
  assert.ok(!pedidos.includes("/fontes/Inter-Regular.ttf"));
  // Só http:// → https:// (sem www).
  assert.equal(pedidos.filter((p) => p.startsWith("http:/smoke-")).length, 1);
  assert.equal(pedidos.filter((p) => p.startsWith("/smoke-")).length, 0);
  assert.match(r.saida, /uso\/calculo 204/);
  assert.match(r.saida, /certificado/);
  assert.match(r.saida, /smoke lucromarket: ok/);
});

for (const [descricao, mudar, esperado] of [
  ["sem o texto da página inicial", (r) => (r["/"] = html(`<title>LucroMarket</title>${CANONICA_LUCROMARKET}`)), /Descubra quanto realmente sobra de cada venda\./],
  ["sem a canônica", (r) => (r["/"] = html(`<h1>${TEXTO_LUCROMARKET}</h1>`)), /canonical/],
  ["sem /perguntas-frequentes/", (r) => delete r["/perguntas-frequentes/"], /perguntas-frequentes/],
  ["sem /privacidade/", (r) => delete r["/privacidade/"], /privacidade/],
  ["sem /termos/", (r) => delete r["/termos/"], /termos/],
  ["/termos/ sem o <h1>", (r) => (r["/termos/"] = html("<title>LucroMarket</title>")), /Termos de uso/],
  ["404 genérico do Nginx", (r) => delete r["404"], /nao-existe-/],
  ["404 do PrintCost", (r) => (r["404"] = naoEncontrada("<title>Página não encontrada — PrintCost</title>")), /LucroMarket/],
  ["sem /uso/calculo (404 do app)", (r) => delete r["/uso/calculo"], /uso\/calculo: status 404, esperado 204/],
  [
    "/uso/calculo sem no-store",
    (r) => (r["/uso/calculo"] = (_n, m) => (m === "GET" ? { status: 204 } : sinal(m))),
    /uso\/calculo: Cache-Control "no-cache", esperado "no-store"/,
  ],
  ["POST /uso/calculo aceito", (r) => (r["/uso/calculo"] = () => sinal("GET")), /POST .*uso\/calculo: status 204, esperado 405/],
]) {
  test(`lucromarket: ${descricao} → falha`, async (t) => {
    const rotas = lucromarket();
    mudar(rotas);
    const { base } = await servidor(t, rotas);
    const r = await smoke("lucromarket", base, { SMOKE_TENTATIVAS: "1" });
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, esperado);
  });
}

test("lucromarket: http:// sem 301 para o mesmo caminho e consulta em https:// → falha", async (t) => {
  const { base } = await servidor(t, lucromarket(), { redirecionar: () => ({ status: 301, location: "https://localhost/" }) });
  const r = await smoke("lucromarket", base, { SMOKE_TENTATIVAS: "1" });
  assert.equal(r.status, 1, r.saida);
  assert.match(r.saida, /redireciona/);
});

test("SMOKE_FALHAR=lucromarket: falha só o lucromarket", async (t) => {
  const { base } = await servidor(t, { ...producao(), ...lucromarket() });
  const env = { SMOKE_FALHAR: "lucromarket", SMOKE_TENTATIVAS: "1" };
  const falha = await smoke("lucromarket", base, env);
  assert.equal(falha.status, 1, falha.saida);
  assert.match(falha.saida, /SMOKE_FALHAR/);
  const outra = await smoke("site-api", base, env);
  assert.equal(outra.status, 0, outra.saida);
});

test("User-Agent nativcode-smoke/1 em todas as requisições, de todas as unidades", async (t) => {
  for (const [unidade, rotas] of [
    ["site", site()],
    ["site-api", producao()],
    ["reciboja", reciboja()],
    ["orcapro", orcapro()],
    ["printcost", printcost()],
    ["lucromarket", lucromarket()],
  ]) {
    const { base, agentes } = await servidor(t, rotas);
    const r = await smoke(unidade, base);
    assert.equal(r.status, 0, `${unidade}: ${r.saida}`);
    assert.ok(agentes.length > 0);
    assert.deepEqual([...new Set(agentes)], ["nativcode-smoke/1"], unidade);
  }
});

test("SMOKE_FALHAR=reciboja: falha só o reciboja", async (t) => {
  const { base } = await servidor(t, { ...producao(), ...reciboja() });
  const env = { SMOKE_FALHAR: "reciboja", SMOKE_TENTATIVAS: "1" };
  const falha = await smoke("reciboja", base, env);
  assert.equal(falha.status, 1, falha.saida);
  assert.match(falha.saida, /SMOKE_FALHAR/);
  const outra = await smoke("site-api", base, env);
  assert.equal(outra.status, 0, outra.saida);
});

test("SMOKE_FALHAR=orcapro: falha só o orcapro", async (t) => {
  const { base } = await servidor(t, { ...producao(), ...orcapro() });
  const env = { SMOKE_FALHAR: "orcapro", SMOKE_TENTATIVAS: "1" };
  const falha = await smoke("orcapro", base, env);
  assert.equal(falha.status, 1, falha.saida);
  assert.match(falha.saida, /SMOKE_FALHAR/);
  const outra = await smoke("site-api", base, env);
  assert.equal(outra.status, 0, outra.saida);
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
