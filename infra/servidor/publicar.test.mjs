// Testes de infra/servidor/publicar.mjs (spec 005, T005; contracts/publicar.md).
// Raiz temporária em NATIVCODE_RAIZ; pm2 falso em NATIVCODE_PM2 (registra as chamadas).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";

const SCRIPT = path.join(import.meta.dirname, "publicar.mjs");
const SEGREDO = "valor-que-nunca-pode-aparecer";

// ---------------------------------------------------------------- tar (ustar) ---
// Escritor mínimo, para montar arquivos que o `tar` do sistema não gera (caminho
// absoluto, "..", link para fora) do mesmo jeito no macOS e no Linux.

function campo(bloco, inicio, tamanho, texto) {
  const bytes = Buffer.from(texto, "utf8");
  if (bytes.length > tamanho) throw new Error(`campo longo demais: ${texto}`);
  bytes.copy(bloco, inicio);
}

function octal(valor, tamanho) {
  return valor.toString(8).padStart(tamanho - 1, "0") + "\0";
}

function cabecalho({ nome, tipo, tamanho = 0, alvo = "", modo }) {
  const bloco = Buffer.alloc(512);
  campo(bloco, 0, 100, nome);
  campo(bloco, 100, 8, octal(modo, 8));
  campo(bloco, 108, 8, octal(0, 8));
  campo(bloco, 116, 8, octal(0, 8));
  campo(bloco, 124, 12, octal(tamanho, 12));
  campo(bloco, 136, 12, octal(1_700_000_000, 12));
  campo(bloco, 148, 8, "        ");
  campo(bloco, 156, 1, tipo);
  campo(bloco, 157, 100, alvo);
  campo(bloco, 257, 6, "ustar\0");
  campo(bloco, 263, 2, "00");
  let soma = 0;
  for (const byte of bloco) soma += byte;
  campo(bloco, 148, 8, soma.toString(8).padStart(6, "0") + "\0 ");
  return bloco;
}

/** entradas: [{ nome, conteudo? , pasta?: true, link?: alvo }] */
function tarGz(entradas) {
  const partes = [];
  for (const e of entradas) {
    if (e.pasta) {
      partes.push(cabecalho({ nome: e.nome, tipo: "5", modo: 0o755 }));
    } else if (e.vinculo !== undefined) {
      partes.push(cabecalho({ nome: e.nome, tipo: "1", alvo: e.vinculo, modo: 0o644 }));
    } else if (e.link !== undefined) {
      partes.push(cabecalho({ nome: e.nome, tipo: "2", alvo: e.link, modo: 0o777 }));
    } else {
      const dados = Buffer.from(e.conteudo ?? "", "utf8");
      partes.push(cabecalho({ nome: e.nome, tipo: "0", tamanho: dados.length, modo: 0o600 }));
      partes.push(dados, Buffer.alloc((512 - (dados.length % 512)) % 512));
    }
  }
  partes.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(partes));
}

const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");
const commit = (n) => n.toString(16).padStart(40, "0");

function pacoteWeb(texto = "versao") {
  return tarGz([
    { nome: "./", pasta: true },
    { nome: "./index.html", conteudo: `<!doctype html>${texto}` },
    { nome: "./_next/", pasta: true },
    { nome: "./_next/a.js", conteudo: "console.log(1)" },
  ]);
}

/** Conteúdo mínimo do ReciboJá e do OrçaPro (specs 006 e 007, contracts/publicacao.md). */
/** Pacote do LucroMarket (spec 009): as páginas legais e as perguntas frequentes. */
function pacoteLucromarket(texto = "versao") {
  return tarGz([
    { nome: "./", pasta: true },
    { nome: "./index.html", conteudo: `<!doctype html>${texto}` },
    { nome: "./404.html", conteudo: "<!doctype html>404" },
    { nome: "./perguntas-frequentes/", pasta: true },
    { nome: "./perguntas-frequentes/index.html", conteudo: "<!doctype html>perguntas" },
    { nome: "./privacidade/", pasta: true },
    { nome: "./privacidade/index.html", conteudo: "<!doctype html>privacidade" },
    { nome: "./termos/", pasta: true },
    { nome: "./termos/index.html", conteudo: "<!doctype html>termos" },
  ]);
}

function pacoteComPaginasLegais(texto = "versao") {
  return tarGz([
    { nome: "./", pasta: true },
    { nome: "./index.html", conteudo: `<!doctype html>${texto}` },
    { nome: "./404.html", conteudo: "<!doctype html>404" },
    { nome: "./privacidade/", pasta: true },
    { nome: "./privacidade/index.html", conteudo: "<!doctype html>privacidade" },
    { nome: "./termos/", pasta: true },
    { nome: "./termos/index.html", conteudo: "<!doctype html>termos" },
    { nome: "./fontes/", pasta: true },
    { nome: "./fontes/Inter-Regular.ttf", conteudo: "fonte" },
  ]);
}

function pacoteApi() {
  return tarGz([
    { nome: "package.json", conteudo: "{}" },
    { nome: "src/servidor.ts", conteudo: "" },
    { nome: "node_modules/.pnpm/zod@4/node_modules/zod/index.js", conteudo: "" },
    { nome: "node_modules/zod", link: ".pnpm/zod@4/node_modules/zod" },
  ]);
}

// -------------------------------------------------------------------- ambiente ---

// Saúde falsa do serviço de envio, num processo à parte (o `spawnSync` dos testes
// bloqueia este processo). Responde com o status gravado no arquivo de estado e anota
// cada pedido; a porta vai para o arquivo de porta quando o servidor está ouvindo.
const SERVIDOR_SAUDE = `
const http = require("node:http");
const fs = require("node:fs");
const [estado, porta] = process.argv.slice(1);
const srv = http.createServer((req, res) => {
  fs.appendFileSync(estado + ".pedidos", req.url + "\\n");
  res.writeHead(Number(fs.readFileSync(estado, "utf8")) || 500, { "Content-Type": "application/json" });
  res.end("{}");
});
srv.listen(0, "127.0.0.1", () => fs.writeFileSync(porta, String(srv.address().port)));
`;

const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function subirSaude(t, base) {
  const estado = path.join(base, "saude");
  const porta = path.join(base, "saude.porta");
  fs.writeFileSync(estado, "200");
  const filho = spawn(process.execPath, ["-e", SERVIDOR_SAUDE, estado, porta], { stdio: "ignore" });
  t.after(() => filho.kill());
  for (let i = 0; i < 200 && !fs.existsSync(porta); i++) dormir(25);
  assert.ok(fs.existsSync(porta), "servidor de saúde não subiu");
  return {
    url: `http://127.0.0.1:${fs.readFileSync(porta, "utf8")}/api/contato/saude`,
    responder: (status) => fs.writeFileSync(estado, String(status)),
    pedidos: () =>
      fs.existsSync(`${estado}.pedidos`) ? fs.readFileSync(`${estado}.pedidos`, "utf8").split("\n").filter(Boolean) : [],
  };
}

function ambiente(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "publicar-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const raiz = path.join(base, "srv");
  fs.mkdirSync(raiz);
  const registroPm2 = path.join(base, "pm2.log");
  const pm2 = path.join(base, "pm2");
  fs.writeFileSync(pm2, `#!/bin/sh\necho "$@" >> "${registroPm2}"\n`, { mode: 0o755 });
  const saude = subirSaude(t, base);
  const env = {
    PATH: process.env.PATH,
    NATIVCODE_RAIZ: raiz,
    NATIVCODE_PM2: pm2,
    NATIVCODE_ECOSYSTEM: path.join(base, "ecosystem.config.cjs"),
    NATIVCODE_TRAVA_INTERVALO_MS: "50",
    NATIVCODE_TRAVA_ESPERA_MS: "5000",
    NATIVCODE_SAUDE_URL: saude.url,
    NATIVCODE_SAUDE_ESPERA_MS: "1500",
    NATIVCODE_TESTE_SEGREDO: SEGREDO,
  };

  function rodar(argumentos, { entrada, extra = {} } = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...argumentos], {
      env: { ...env, ...extra },
      input: entrada,
      encoding: "utf8",
      maxBuffer: 1 << 20,
    });
    assert.ok(!`${r.stdout}${r.stderr}`.includes(SEGREDO), "imprimiu variável de ambiente");
    return r;
  }

  function rodarAssincrono(argumentos, extra = {}) {
    const filho = spawn(process.execPath, [SCRIPT, ...argumentos], {
      env: { ...env, ...extra },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let saida = "";
    filho.stdout.on("data", (d) => (saida += d));
    filho.stderr.on("data", (d) => (saida += d));
    return new Promise((resolve) => filho.on("close", (status) => resolve({ status, saida })));
  }

  function receber(unidade, c, pacote, hash = sha(pacote)) {
    return rodar(["receber", unidade, c, hash], { entrada: pacote });
  }

  const pacotePadrao = (unidade, c) =>
    unidade === "site-api" ? pacoteApi() : unidade === "lucromarket" ? pacoteLucromarket(c) : ["reciboja", "orcapro", "printcost"].includes(unidade)
        ? pacoteComPaginasLegais(c)
        : pacoteWeb(c);

  function publicar(unidade, c, pacote = pacotePadrao(unidade, c)) {
    const r1 = receber(unidade, c, pacote);
    assert.equal(r1.status, 0, r1.stderr);
    const r2 = rodar(["ativar", unidade, c]);
    assert.equal(r2.status, 0, r2.stderr);
  }

  const historico = (unidade) => {
    const arquivo = path.join(raiz, unidade, "historico.log");
    return fs.existsSync(arquivo) ? fs.readFileSync(arquivo, "utf8").split("\n").filter(Boolean) : [];
  };
  const noAr = (unidade) => {
    try {
      return fs.readlinkSync(path.join(raiz, unidade, "current"));
    } catch {
      return null;
    }
  };
  const guardadas = (unidade) => {
    const pasta = path.join(raiz, unidade, "releases");
    return fs.existsSync(pasta) ? fs.readdirSync(pasta).sort() : [];
  };
  const chamadasPm2 = () =>
    fs.existsSync(registroPm2) ? fs.readFileSync(registroPm2, "utf8").split("\n").filter(Boolean) : [];

  /** Lista tudo sob a raiz (sem seguir links), para provar que um pedido recusado não mudou nada. */
  const fotografia = () => {
    const lista = [];
    const pendentes = [""];
    while (pendentes.length > 0) {
      const relativa = pendentes.pop();
      for (const e of fs.readdirSync(path.join(raiz, relativa), { withFileTypes: true })) {
        const nome = path.join(relativa, e.name);
        lista.push(e.isSymbolicLink() ? `${nome} -> ${fs.readlinkSync(path.join(raiz, nome))}` : nome);
        if (e.isDirectory()) pendentes.push(nome);
      }
    }
    return lista.sort();
  };

  return { raiz, ecosystem: env.NATIVCODE_ECOSYSTEM, saude, rodar, rodarAssincrono, receber, publicar, historico, noAr, guardadas, chamadasPm2, fotografia };
}

const DATA = String.raw`\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z`;

// ------------------------------------------------------------------ validação ---

test("pedidos fora do contrato terminam com 2 e não mudam nada", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  const antes = amb.fotografia();
  const pacote = pacoteWeb();

  for (const argumentos of [
    [],
    ["apagar", "site"],
    ["ativar", "outro", commit(1)],
    ["ativar", "site", "abc"],
    ["ativar", "site", commit(1).toUpperCase().replace(/0/g, "A")],
    ["ativar", "site", commit(1).slice(1)],
    ["ativar", "site", `${commit(1)}0`],
    ["ativar", "site", commit(1), "extra"],
    ["ativar", "site"],
    ["receber", "site", commit(2), "xyz"],
    ["receber", "site", commit(2), sha(pacote).toUpperCase()],
    ["receber", "site", commit(2)],
    ["estado", "site", "extra"],
    ["estado", "../site"],
    ["reverter"],
    ["reverter", "todas"],
    ["reverter", "outro"],
    ["reverter", "site", "abc"],
    ["reverter", "site", commit(1), "extra"],
  ]) {
    const r = amb.rodar(argumentos, { entrada: pacote });
    assert.equal(r.status, 2, `esperava 2 para ${JSON.stringify(argumentos)}: ${r.stderr}`);
    assert.match(r.stderr, /pedido recusado/);
  }
  assert.deepEqual(amb.fotografia(), antes);
});

test("lê o pedido de SSH_ORIGINAL_COMMAND e recusa qualquer coisa além do formato", (t) => {
  const amb = ambiente(t);
  const ok = amb.rodar([], { extra: { SSH_ORIGINAL_COMMAND: "estado site" } });
  assert.equal(ok.status, 0, ok.stderr);
  assert.ok("site" in JSON.parse(ok.stdout));

  for (const pedido of ["estado; id", "estado  site", " estado", "estado\nsite", "estado $(id)", ""]) {
    const r = amb.rodar([], { extra: { SSH_ORIGINAL_COMMAND: pedido } });
    assert.equal(r.status, 2, `esperava 2 para ${JSON.stringify(pedido)}`);
  }
  // Com SSH_ORIGINAL_COMMAND presente, os argumentos são ignorados.
  const r = amb.rodar(["estado"], { extra: { SSH_ORIGINAL_COMMAND: "apagar" } });
  assert.equal(r.status, 2);
});

// -------------------------------------------------------------------- receber ---

test("receber: confere, extrai em releases/<commit> com dono e permissões 755/644", (t) => {
  const amb = ambiente(t);
  const r = amb.receber("site", commit(1), pacoteWeb());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /receber: conferido/);

  const versao = path.join(amb.raiz, "site", "releases", commit(1));
  assert.equal(fs.readFileSync(path.join(versao, "index.html"), "utf8"), `<!doctype html>versao`);
  for (const [rel, modo] of [
    ["", 0o755],
    ["_next", 0o755],
    ["index.html", 0o644],
    ["_next/a.js", 0o644],
  ]) {
    const info = fs.statSync(path.join(versao, rel));
    assert.equal(info.mode & 0o777, modo, `modo de ${rel || "."}`);
    assert.equal(info.uid, process.getuid(), `dono de ${rel || "."}`);
  }
  assert.equal(amb.noAr("site"), null, "receber não põe no ar");
  assert.deepEqual(fs.readdirSync(path.join(amb.raiz, "entrada")), [], "entrada limpa");
  assert.match(amb.historico("site").at(-1), new RegExp(`^${DATA} receber site ${commit(1)} ok$`));
});

test("receber: aceita o pacote do site-api com links internos do pnpm", (t) => {
  const amb = ambiente(t);
  const r = amb.receber("site-api", commit(1), pacoteApi());
  assert.equal(r.status, 0, r.stderr);
  const link = path.join(amb.raiz, "site-api", "releases", commit(1), "node_modules", "zod");
  assert.ok(fs.lstatSync(link).isSymbolicLink());
});

test("receber: SHA-256 diferente → 5, nada gravado", (t) => {
  const amb = ambiente(t);
  const r = amb.receber("site", commit(1), pacoteWeb(), sha(Buffer.from("outro")));
  assert.equal(r.status, 5, r.stderr);
  assert.deepEqual(amb.guardadas("site"), []);
  assert.deepEqual(fs.readdirSync(path.join(amb.raiz, "entrada")), []);
});

test("receber: acima de 50 MB → 4, nada gravado", (t) => {
  const amb = ambiente(t);
  const grande = Buffer.alloc(50 * 1024 * 1024 + 1);
  const r = amb.receber("site", commit(1), grande);
  assert.equal(r.status, 4, r.stderr);
  assert.deepEqual(amb.guardadas("site"), []);
  assert.deepEqual(fs.readdirSync(path.join(amb.raiz, "entrada")), []);
});

for (const [descricao, entradas, unidade] of [
  [".env na raiz", [{ nome: "index.html", conteudo: "x" }, { nome: ".env", conteudo: "A=1" }]],
  [".env em subpasta", [{ nome: "index.html", conteudo: "x" }, { nome: "a/b/.env", conteudo: "A=1" }]],
  ["caminho absoluto", [{ nome: "index.html", conteudo: "x" }, { nome: "/tmp/fora.txt", conteudo: "x" }]],
  ["'..' no caminho", [{ nome: "index.html", conteudo: "x" }, { nome: "a/../../fora.txt", conteudo: "x" }]],
  ["link para fora", [{ nome: "index.html", conteudo: "x" }, { nome: "fora", link: "../../.." }]],
  ["link absoluto", [{ nome: "index.html", conteudo: "x" }, { nome: "fora", link: "/etc" }]],
  [
    "arquivo gravado através de link",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "pasta", link: "." },
      { nome: "pasta/outro.html", conteudo: "x" },
    ],
  ],
  [
    "link que escapa através de outro link",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "l", link: "." },
      { nome: "m", link: "l/.." },
    ],
  ],
  ["link quebrado", [{ nome: "index.html", conteudo: "x" }, { nome: "quebrado", link: "nao-existe" }]],
  ["vínculo físico", [{ nome: "index.html", conteudo: "x" }, { nome: "outro", vinculo: "index.html" }]],
  ["sem index.html (site)", [{ nome: "outra.html", conteudo: "x" }]],
  ["sem index.html (precifica)", [{ nome: "outra.html", conteudo: "x" }], "precifica"],
  ["reciboja só com index.html (pacote do precifica)", [{ nome: "index.html", conteudo: "x" }], "reciboja"],
  [
    "reciboja sem termos/index.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "404.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
    ],
    "reciboja",
  ],
  [
    "reciboja sem 404.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "reciboja",
  ],
  ["orcapro só com index.html (pacote do precifica)", [{ nome: "index.html", conteudo: "x" }], "orcapro"],
  [
    "orcapro sem privacidade/index.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "404.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "orcapro",
  ],
  [
    "orcapro sem 404.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "orcapro",
  ],
  ["printcost só com index.html (pacote do precifica)", [{ nome: "index.html", conteudo: "x" }], "printcost"],
  ["printcost sem index.html", [{ nome: "404.html", conteudo: "x" }], "printcost"],
  [
    "lucromarket só com index.html e 404.html (pacote do printcost)",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "404.html", conteudo: "x" },
    ],
    "lucromarket",
  ],
  [
    "lucromarket sem index.html",
    [
      { nome: "404.html", conteudo: "x" },
      { nome: "perguntas-frequentes/index.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "lucromarket",
  ],
  [
    "lucromarket sem 404.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "perguntas-frequentes/index.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "lucromarket",
  ],
  [
    "lucromarket sem perguntas-frequentes/index.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "404.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "lucromarket",
  ],
  [
    "lucromarket sem privacidade/index.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "404.html", conteudo: "x" },
      { nome: "perguntas-frequentes/index.html", conteudo: "x" },
      { nome: "termos/index.html", conteudo: "x" },
    ],
    "lucromarket",
  ],
  [
    "lucromarket sem termos/index.html",
    [
      { nome: "index.html", conteudo: "x" },
      { nome: "404.html", conteudo: "x" },
      { nome: "perguntas-frequentes/index.html", conteudo: "x" },
      { nome: "privacidade/index.html", conteudo: "x" },
    ],
    "lucromarket",
  ],
  ["site-api sem node_modules", [{ nome: "package.json", conteudo: "{}" }, { nome: "src/servidor.ts", conteudo: "" }], "site-api"],
]) {
  test(`receber: ${descricao} → 6, nada gravado`, (t) => {
    const amb = ambiente(t);
    const r = amb.receber(unidade ?? "site", commit(1), tarGz(entradas));
    assert.equal(r.status, 6, r.stderr);
    assert.deepEqual(amb.guardadas(unidade ?? "site"), []);
    assert.deepEqual(fs.readdirSync(path.join(amb.raiz, "entrada")), []);
    assert.ok(!fs.existsSync(path.join(path.dirname(amb.raiz), "fora.txt")));
  });
}

test("receber: arquivo que não é tar.gz → 6", (t) => {
  const amb = ambiente(t);
  const r = amb.receber("site", commit(1), Buffer.from("não é um tar"));
  assert.equal(r.status, 6, r.stderr);
  assert.deepEqual(amb.guardadas("site"), []);
});

test("receber: mesmo commit já no ar → 0 sem gravar nada (Versão.conteúdo intacta)", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  const linhas = amb.historico("site").length;
  const antes = amb.fotografia();

  const r = amb.receber("site", commit(1), pacoteWeb("diferente"));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /receber: já no ar/);
  assert.deepEqual(amb.fotografia(), antes);
  assert.equal(amb.historico("site").length, linhas);
  const index = path.join(amb.raiz, "site", "current", "index.html");
  assert.equal(fs.readFileSync(index, "utf8"), `<!doctype html>${commit(1)}`);
});

test("receber: versão guardada que não está no ar é recebida de novo", (t) => {
  const amb = ambiente(t);
  assert.equal(amb.receber("site", commit(1), pacoteWeb("primeira")).status, 0);
  const r = amb.receber("site", commit(1), pacoteWeb("segunda"));
  assert.equal(r.status, 0, r.stderr);
  const index = path.join(amb.raiz, "site", "releases", commit(1), "index.html");
  assert.equal(fs.readFileSync(index, "utf8"), "<!doctype html>segunda");
});

// --------------------------------------------------------------------- ativar ---

test("ativar: versão inexistente → 8, nada muda", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  const antes = amb.fotografia();
  const r = amb.rodar(["ativar", "site", commit(2)]);
  assert.equal(r.status, 8, r.stderr);
  assert.deepEqual(amb.fotografia(), antes);
  assert.equal(amb.noAr("site"), `releases/${commit(1)}`);
});

test("ativar: troca o link e registra a anterior no histórico", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  assert.equal(amb.noAr("site"), `releases/${commit(1)}`, "link relativo");
  assert.match(amb.historico("site").at(-1), new RegExp(`^${DATA} ativar site ${commit(1)} anterior=- ok$`));

  amb.publicar("site", commit(2));
  assert.equal(amb.noAr("site"), `releases/${commit(2)}`);
  assert.match(
    amb.historico("site").at(-1),
    new RegExp(`^${DATA} ativar site ${commit(2)} anterior=${commit(1)} ok$`),
  );
  assert.ok(fs.lstatSync(path.join(amb.raiz, "site", "current")).isSymbolicLink());
  assert.ok(!fs.existsSync(path.join(amb.raiz, "site", "current.novo")));
  // Outras unidades não mudam.
  assert.equal(amb.noAr("precifica"), null);
});

test("ativar: versão já no ar → 0 sem reiniciar o serviço", (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  const chamadas = amb.chamadasPm2().length;
  const linhas = amb.historico("site-api").length;

  const r = amb.rodar(["ativar", "site-api", commit(1)]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ativar: já no ar/);
  assert.equal(amb.chamadasPm2().length, chamadas);
  assert.equal(amb.historico("site-api").length, linhas);
});

test("ativar site-api: inicia ou reinicia pelo ecosystem e salva a lista do pm2", (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  // Na primeira publicação ainda não há processo: `restart` falharia; `startOrRestart`
  // inicia. `save` mantém o serviço depois de reiniciar o servidor.
  assert.deepEqual(amb.chamadasPm2(), [
    `startOrRestart ${amb.ecosystem} --only nativcode-site-api`,
    "save",
  ]);
  // Outras unidades não mexem no pm2.
  amb.publicar("site", commit(1));
  assert.equal(amb.chamadasPm2().length, 2);
});

// ------------------------------------------------------------- saúde (T029) ---

test("ativar site-api: espera 200 da saúde depois de reiniciar", (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  assert.deepEqual(amb.saude.pedidos(), ["/api/contato/saude"]);
});

test("ativar site-api: a saúde que demora a responder 200 ainda conta (dentro do prazo)", async (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  const r1 = amb.receber("site-api", commit(2), pacoteApi());
  assert.equal(r1.status, 0, r1.stderr);
  amb.saude.responder(503);
  const pedido = amb.rodarAssincrono(["ativar", "site-api", commit(2)]);
  setTimeout(() => amb.saude.responder(200), 400);
  const r = await pedido;
  assert.equal(r.status, 0, r.saida);
  assert.equal(amb.noAr("site-api"), `releases/${commit(2)}`);
  assert.ok(amb.saude.pedidos().length > 2, "consultou a saúde mais de uma vez");
});

test("ativar site-api: sem 200 no prazo → volta o link, reinicia de novo, registra falha e sai com 9", (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  const r1 = amb.receber("site-api", commit(2), pacoteApi());
  assert.equal(r1.status, 0, r1.stderr);
  amb.saude.responder(503);
  const chamadasAntes = amb.chamadasPm2().length;

  const inicio = Date.now();
  const r = amb.rodar(["ativar", "site-api", commit(2)]);
  assert.equal(r.status, 9, r.stderr);
  assert.ok(Date.now() - inicio >= 1500, "esperou o prazo da saúde");
  assert.match(r.stderr, /saúde/);
  assert.equal(amb.noAr("site-api"), `releases/${commit(1)}`);
  const reinicio = [`startOrRestart ${amb.ecosystem} --only nativcode-site-api`, "save"];
  assert.deepEqual(amb.chamadasPm2().slice(chamadasAntes), [...reinicio, ...reinicio]);
  assert.match(
    amb.historico("site-api").at(-1),
    new RegExp(`^${DATA} ativar site-api ${commit(2)} anterior=${commit(1)} falha$`),
  );
  // A versão com falha continua guardada; o estado segue apontando a anterior como no ar.
  assert.ok(amb.guardadas("site-api").includes(commit(2)));
  const estado = JSON.parse(amb.rodar(["estado", "site-api"]).stdout)["site-api"];
  assert.equal(estado.no_ar, commit(1));
});

test("ativar site-api: serviço que não atende (conexão recusada) também é falha de saúde", (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  const r1 = amb.receber("site-api", commit(2), pacoteApi());
  assert.equal(r1.status, 0, r1.stderr);
  const r = amb.rodar(["ativar", "site-api", commit(2)], {
    extra: { NATIVCODE_SAUDE_URL: "http://127.0.0.1:9/api/contato/saude", NATIVCODE_SAUDE_ESPERA_MS: "500" },
  });
  assert.equal(r.status, 9, r.stderr);
  assert.equal(amb.noAr("site-api"), `releases/${commit(1)}`);
});

test("ativar site e precifica: não consultam a saúde do serviço", (t) => {
  const amb = ambiente(t);
  amb.saude.responder(503);
  amb.publicar("site", commit(1));
  amb.publicar("precifica", commit(1));
  assert.deepEqual(amb.saude.pedidos(), []);
});

test("reciboja: unidade aceita; receber, ativar, reverter e estado, sem pm2 nem saúde (spec 006)", (t) => {
  const amb = ambiente(t);
  amb.saude.responder(503);
  amb.publicar("reciboja", commit(1));
  amb.publicar("reciboja", commit(2));
  assert.equal(amb.noAr("reciboja"), `releases/${commit(2)}`);
  const versao = path.join(amb.raiz, "reciboja", "releases", commit(2));
  for (const arquivo of ["index.html", "404.html", "privacidade/index.html", "termos/index.html", "fontes/Inter-Regular.ttf"]) {
    assert.ok(fs.statSync(path.join(versao, arquivo)).isFile(), arquivo);
  }

  const r = amb.rodar(["reverter", "reciboja"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("reciboja"), `releases/${commit(1)}`);
  assert.match(amb.historico("reciboja").at(-1), new RegExp(`^${DATA} reverter reciboja ${commit(1)} anterior=${commit(2)} ok$`));

  const estado = JSON.parse(amb.rodar(["estado", "reciboja"]).stdout);
  assert.deepEqual(Object.keys(estado), ["reciboja"]);
  assert.equal(estado.reciboja.no_ar, commit(1));
  assert.deepEqual(amb.chamadasPm2(), [], "sem pm2");
  assert.deepEqual(amb.saude.pedidos(), [], "sem saúde do serviço");
  // As outras unidades não foram tocadas.
  for (const outra of ["site", "site-api", "precifica"]) assert.equal(amb.noAr(outra), null);
});

test("orcapro: unidade aceita; receber, ativar, reverter e estado, sem pm2 nem saúde (spec 007)", (t) => {
  const amb = ambiente(t);
  amb.saude.responder(503);
  amb.publicar("reciboja", commit(9));
  amb.publicar("orcapro", commit(1));
  amb.publicar("orcapro", commit(2));
  assert.equal(amb.noAr("orcapro"), `releases/${commit(2)}`);
  const versao = path.join(amb.raiz, "orcapro", "releases", commit(2));
  for (const arquivo of ["index.html", "404.html", "privacidade/index.html", "termos/index.html", "fontes/Inter-Regular.ttf"]) {
    assert.ok(fs.statSync(path.join(versao, arquivo)).isFile(), arquivo);
  }

  const r = amb.rodar(["reverter", "orcapro"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("orcapro"), `releases/${commit(1)}`);
  assert.match(amb.historico("orcapro").at(-1), new RegExp(`^${DATA} reverter orcapro ${commit(1)} anterior=${commit(2)} ok$`));

  const estado = JSON.parse(amb.rodar(["estado", "orcapro"]).stdout);
  assert.deepEqual(Object.keys(estado), ["orcapro"]);
  assert.equal(estado.orcapro.no_ar, commit(1));
  assert.deepEqual(amb.chamadasPm2(), [], "sem pm2");
  assert.deepEqual(amb.saude.pedidos(), [], "sem saúde do serviço");
  // As outras unidades não foram tocadas (o ReciboJá continua na mesma versão).
  for (const outra of ["site", "site-api", "precifica"]) assert.equal(amb.noAr(outra), null);
  assert.equal(amb.noAr("reciboja"), `releases/${commit(9)}`);
});

test("printcost: unidade aceita; receber, ativar, reverter e estado, sem pm2 nem saúde (spec 008)", (t) => {
  const amb = ambiente(t);
  amb.saude.responder(503);
  amb.publicar("orcapro", commit(9));
  amb.publicar("printcost", commit(1));
  amb.publicar("printcost", commit(2));
  assert.equal(amb.noAr("printcost"), `releases/${commit(2)}`);
  const versao = path.join(amb.raiz, "printcost", "releases", commit(2));
  for (const arquivo of ["index.html", "404.html"]) assert.ok(fs.statSync(path.join(versao, arquivo)).isFile(), arquivo);

  const r = amb.rodar(["reverter", "printcost"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("printcost"), `releases/${commit(1)}`);
  assert.match(amb.historico("printcost").at(-1), new RegExp(`^${DATA} reverter printcost ${commit(1)} anterior=${commit(2)} ok$`));

  const estado = JSON.parse(amb.rodar(["estado", "printcost"]).stdout);
  assert.deepEqual(Object.keys(estado), ["printcost"]);
  assert.equal(estado.printcost.no_ar, commit(1));
  assert.deepEqual(amb.chamadasPm2(), [], "sem pm2");
  assert.deepEqual(amb.saude.pedidos(), [], "sem saúde do serviço");
  // As outras unidades não foram tocadas (o OrçaPro continua na mesma versão).
  for (const outra of ["site", "site-api", "precifica", "reciboja"]) assert.equal(amb.noAr(outra), null);
  assert.equal(amb.noAr("orcapro"), `releases/${commit(9)}`);
});

test("lucromarket: unidade aceita; receber, ativar, reverter e estado, sem pm2 nem saúde (spec 009)", (t) => {
  const amb = ambiente(t);
  amb.saude.responder(503);
  amb.publicar("printcost", commit(9));
  amb.publicar("lucromarket", commit(1));
  amb.publicar("lucromarket", commit(2));
  assert.equal(amb.noAr("lucromarket"), `releases/${commit(2)}`);
  const versao = path.join(amb.raiz, "lucromarket", "releases", commit(2));
  for (const arquivo of ["index.html", "404.html", "perguntas-frequentes/index.html", "privacidade/index.html", "termos/index.html"]) {
    assert.ok(fs.statSync(path.join(versao, arquivo)).isFile(), arquivo);
  }

  const r = amb.rodar(["reverter", "lucromarket"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("lucromarket"), `releases/${commit(1)}`);
  assert.match(amb.historico("lucromarket").at(-1), new RegExp(`^${DATA} reverter lucromarket ${commit(1)} anterior=${commit(2)} ok$`));

  const estado = JSON.parse(amb.rodar(["estado", "lucromarket"]).stdout);
  assert.deepEqual(Object.keys(estado), ["lucromarket"]);
  assert.equal(estado.lucromarket.no_ar, commit(1));
  assert.deepEqual(amb.chamadasPm2(), [], "sem pm2");
  assert.deepEqual(amb.saude.pedidos(), [], "sem saúde do serviço");
  // As outras unidades não foram tocadas (o PrintCost continua na mesma versão).
  for (const outra of ["site", "site-api", "precifica", "reciboja", "orcapro"]) assert.equal(amb.noAr(outra), null);
  assert.equal(amb.noAr("printcost"), `releases/${commit(9)}`);
});

// ------------------------------------------------------------ reverter (T028) ---

test("reverter sem commit: volta à anterior da última ativação e registra o evento", (t) => {
  const amb = ambiente(t);
  amb.publicar("precifica", commit(1));
  amb.publicar("precifica", commit(2));

  const r = amb.rodar(["reverter", "precifica"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /reverter: no ar/);
  assert.equal(amb.noAr("precifica"), `releases/${commit(1)}`);
  assert.match(
    amb.historico("precifica").at(-1),
    new RegExp(`^${DATA} reverter precifica ${commit(1)} anterior=${commit(2)} ok$`),
  );
  // A versão revertida continua guardada (pode voltar com `reverter <commit>`).
  assert.deepEqual(amb.guardadas("precifica"), [commit(1), commit(2)]);
  const estado = JSON.parse(amb.rodar(["estado", "precifica"]).stdout).precifica;
  assert.equal(estado.no_ar, commit(1));
  assert.equal(estado.anterior, commit(2));
});

test("reverter com commit guardado: vai a ele", (t) => {
  const amb = ambiente(t);
  for (const n of [1, 2, 3]) amb.publicar("site", commit(n));
  const r = amb.rodar(["reverter", "site", commit(1)]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("site"), `releases/${commit(1)}`);
  assert.match(amb.historico("site").at(-1), new RegExp(`reverter site ${commit(1)} anterior=${commit(3)} ok$`));
});

test("reverter também aceita o pedido por SSH_ORIGINAL_COMMAND", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  amb.publicar("site", commit(2));
  const r = amb.rodar([], { extra: { SSH_ORIGINAL_COMMAND: `reverter site ${commit(1)}` } });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("site"), `releases/${commit(1)}`);
});

test("reverter sem versão anterior → 10, nada muda", (t) => {
  const amb = ambiente(t);
  // Nada publicado.
  assert.equal(amb.rodar(["reverter", "site"]).status, 10);
  // Só uma ativação: anterior=-.
  amb.publicar("site", commit(1));
  const antes = amb.fotografia();
  const r = amb.rodar(["reverter", "site"]);
  assert.equal(r.status, 10, r.stderr);
  assert.match(r.stderr, /anterior/);
  assert.deepEqual(amb.fotografia(), antes);
});

test("reverter para commit que não está guardado → 8, nada muda", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  amb.publicar("site", commit(2));
  const antes = amb.fotografia();
  const r = amb.rodar(["reverter", "site", commit(9)]);
  assert.equal(r.status, 8, r.stderr);
  assert.deepEqual(amb.fotografia(), antes);
});

test("reverter para a versão já no ar → 0 sem mudar nada", (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  amb.publicar("site", commit(2));
  const antes = amb.fotografia();
  const r = amb.rodar(["reverter", "site", commit(2)]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /reverter: já no ar/);
  assert.deepEqual(amb.fotografia(), antes);
});

test("reverter uma unidade não muda as outras", (t) => {
  const amb = ambiente(t);
  for (const unidade of ["site", "precifica", "site-api"]) {
    amb.publicar(unidade, commit(1));
    amb.publicar(unidade, commit(2));
  }
  const chamadas = amb.chamadasPm2().length;
  const r = amb.rodar(["reverter", "precifica"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("precifica"), `releases/${commit(1)}`);
  assert.equal(amb.noAr("site"), `releases/${commit(2)}`);
  assert.equal(amb.noAr("site-api"), `releases/${commit(2)}`);
  assert.equal(amb.chamadasPm2().length, chamadas, "não reinicia o serviço de envio");
});

test("reverter site-api: reinicia, confere a saúde e, sem 200, volta ao que estava (9)", (t) => {
  const amb = ambiente(t);
  amb.publicar("site-api", commit(1));
  amb.publicar("site-api", commit(2));
  const chamadas = amb.chamadasPm2().length;

  const ok = amb.rodar(["reverter", "site-api"]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(amb.noAr("site-api"), `releases/${commit(1)}`);
  assert.equal(amb.chamadasPm2().length, chamadas + 2);

  amb.saude.responder(503);
  const falha = amb.rodar(["reverter", "site-api", commit(2)]);
  assert.equal(falha.status, 9, falha.stderr);
  assert.equal(amb.noAr("site-api"), `releases/${commit(1)}`);
  assert.match(
    amb.historico("site-api").at(-1),
    new RegExp(`reverter site-api ${commit(2)} anterior=${commit(1)} falha$`),
  );
});

test("ativar: a troca nunca deixa `current` ausente (rename atômico)", { timeout: 30_000 }, async (t) => {
  const amb = ambiente(t);
  amb.publicar("site", commit(1));
  assert.equal(amb.receber("site", commit(2), pacoteWeb()).status, 0);

  let terminou = false;
  const trocas = (async () => {
    try {
      for (let i = 0; i < 6; i++) {
        const r = await amb.rodarAssincrono(["ativar", "site", commit(i % 2 === 0 ? 2 : 1)]);
        assert.equal(r.status, 0, r.saida);
      }
    } finally {
      terminou = true;
    }
  })();

  const current = path.join(amb.raiz, "site", "current");
  let leituras = 0;
  while (!terminou) {
    const alvo = fs.readlinkSync(current); // lança se o link sumir
    assert.match(alvo, /^releases\/[0-9a-f]{40}$/);
    leituras++;
    await new Promise((resolve) => setImmediate(resolve));
  }
  await trocas;
  assert.ok(leituras > 0);
});

test("ativar: retenção guarda 5 versões e nunca apaga a no ar nem a anterior", (t) => {
  const amb = ambiente(t);
  for (let n = 1; n <= 7; n++) amb.publicar("site", commit(n));
  assert.equal(amb.guardadas("site").length, 5);
  assert.deepEqual(amb.guardadas("site"), [3, 4, 5, 6, 7].map(commit));

  // Versões recebidas depois da última ativação são mais recentes que a no ar;
  // mesmo assim a anterior (7) fica quando a 13 entra no ar.
  for (let n = 8; n <= 12; n++) assert.equal(amb.receber("site", commit(n), pacoteWeb()).status, 0);
  amb.publicar("site", commit(13));
  const ficaram = amb.guardadas("site");
  assert.equal(ficaram.length, 5);
  assert.ok(ficaram.includes(commit(13)), "no ar");
  assert.ok(ficaram.includes(commit(7)), "anterior");
  assert.deepEqual(ficaram, [7, 10, 11, 12, 13].map(commit));
});

// --------------------------------------------------------------------- estado ---

test("estado: JSON do contrato, inclusive sem nada publicado", (t) => {
  const amb = ambiente(t);
  const vazio = amb.rodar(["estado"]);
  assert.equal(vazio.status, 0, vazio.stderr);
  const inicial = JSON.parse(vazio.stdout);
  assert.deepEqual(Object.keys(inicial).sort(), ["lucromarket", "orcapro", "precifica", "printcost", "reciboja", "site", "site-api"]);
  assert.deepEqual(inicial.lucromarket, { no_ar: null, desde: null, anterior: null, guardadas: [] });
  assert.deepEqual(inicial.orcapro, { no_ar: null, desde: null, anterior: null, guardadas: [] });
  assert.deepEqual(inicial.printcost, { no_ar: null, desde: null, anterior: null, guardadas: [] });
  assert.deepEqual(inicial.reciboja, { no_ar: null, desde: null, anterior: null, guardadas: [] });
  assert.deepEqual(inicial.site, { no_ar: null, desde: null, anterior: null, guardadas: [] });

  amb.publicar("site", commit(1));
  amb.publicar("site", commit(2));
  const r = amb.rodar(["estado", "site"]);
  assert.equal(r.status, 0, r.stderr);
  const estado = JSON.parse(r.stdout);
  assert.deepEqual(Object.keys(estado), ["site"]);
  assert.equal(estado.site.no_ar, commit(2));
  assert.equal(estado.site.anterior, commit(1));
  assert.match(estado.site.desde, new RegExp(`^${DATA}$`));
  assert.deepEqual([...estado.site.guardadas].sort(), [commit(1), commit(2)]);
});

// ---------------------------------------------------------------------- trava ---

test("trava ocupada: o pedido espera e conclui quando ela é liberada", async (t) => {
  const amb = ambiente(t);
  assert.equal(amb.receber("site", commit(1), pacoteWeb()).status, 0);
  const trava = path.join(amb.raiz, ".trava");
  fs.writeFileSync(trava, "outra operação");

  const pedido = amb.rodarAssincrono(["ativar", "site", commit(1)]);
  await new Promise((resolve) => setTimeout(resolve, 400));
  assert.equal(amb.noAr("site"), null, "esperou a trava");
  fs.rmSync(trava);

  const r = await pedido;
  assert.equal(r.status, 0, r.saida);
  assert.equal(amb.noAr("site"), `releases/${commit(1)}`);
  assert.ok(!fs.existsSync(trava), "a trava é removida no fim");
});

test("trava ocupada além do tempo de espera → 11, nada muda", (t) => {
  const amb = ambiente(t);
  assert.equal(amb.receber("site", commit(1), pacoteWeb()).status, 0);
  const trava = path.join(amb.raiz, ".trava");
  fs.writeFileSync(trava, "outra operação");

  const r = amb.rodar(["ativar", "site", commit(1)], { extra: { NATIVCODE_TRAVA_ESPERA_MS: "300" } });
  assert.equal(r.status, 11, r.stderr);
  assert.equal(amb.noAr("site"), null);
  assert.ok(fs.existsSync(trava), "não remove a trava de outra operação");
});

test("trava com mais de 15 min é considerada abandonada", (t) => {
  const amb = ambiente(t);
  assert.equal(amb.receber("site", commit(1), pacoteWeb()).status, 0);
  const trava = path.join(amb.raiz, ".trava");
  fs.writeFileSync(trava, "abandonada");
  const antiga = new Date(Date.now() - 16 * 60 * 1000);
  fs.utimesSync(trava, antiga, antiga);

  const r = amb.rodar(["ativar", "site", commit(1)], { extra: { NATIVCODE_TRAVA_ESPERA_MS: "300" } });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(amb.noAr("site"), `releases/${commit(1)}`);
});

test("estado não espera a trava", (t) => {
  const amb = ambiente(t);
  fs.writeFileSync(path.join(amb.raiz, ".trava"), "outra operação");
  const r = amb.rodar(["estado"], { extra: { NATIVCODE_TRAVA_ESPERA_MS: "60000" } });
  assert.equal(r.status, 0, r.stderr);
});
