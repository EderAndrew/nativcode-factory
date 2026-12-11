// Testes de infra/ci/empacotar.mjs (spec 005, T004; research §1, §6).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SCRIPT = path.join(import.meta.dirname, "empacotar.mjs");

function pastaTemporaria() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "empacotar-"));
}

function escrever(raiz, arquivos) {
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const destino = path.join(raiz, nome);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, conteudo);
  }
}

function empacotar(unidade, pasta, destino) {
  return spawnSync(process.execPath, [SCRIPT, unidade, pasta, destino], {
    encoding: "utf8",
  });
}

function cenario(arquivos, unidade = "site") {
  const base = pastaTemporaria();
  const pasta = path.join(base, "pacote");
  fs.mkdirSync(pasta);
  escrever(pasta, arquivos);
  const destino = path.join(base, "saida", `${unidade}.tar.gz`);
  return { base, pasta, destino, resultado: empacotar(unidade, pasta, destino) };
}

test("gera tar.gz e .sha256 de uma pasta; o SHA-256 bate com crypto", (t) => {
  const { base, destino, resultado } = cenario({
    "index.html": "<!doctype html>",
    "_next/static/a.js": "console.log(1)",
  });
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));

  assert.equal(resultado.status, 0, resultado.stderr);
  assert.ok(fs.existsSync(destino));
  const esperado = createHash("sha256").update(fs.readFileSync(destino)).digest("hex");
  const linha = fs.readFileSync(`${destino}.sha256`, "utf8");
  // Formato do sha256sum: "<hex>  <nome>", conferível com `sha256sum -c`.
  assert.equal(linha, `${esperado}  site.tar.gz\n`);
});

test("os caminhos dentro do arquivo são relativos e sem '..'", (t) => {
  const { base, destino, resultado } = cenario({
    "index.html": "x",
    "sub/pasta/arquivo.txt": "y",
  });
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  assert.equal(resultado.status, 0, resultado.stderr);

  const lista = spawnSync("tar", ["-tzf", destino], { encoding: "utf8" });
  assert.equal(lista.status, 0, lista.stderr);
  const nomes = lista.stdout.split("\n").filter(Boolean);
  assert.ok(nomes.length > 0);
  for (const nome of nomes) {
    assert.ok(!nome.startsWith("/"), `caminho absoluto: ${nome}`);
    assert.ok(!nome.split("/").includes(".."), `caminho com '..': ${nome}`);
  }
  const normalizados = nomes.map((n) => n.replace(/^\.\//, "").replace(/\/$/, ""));
  assert.ok(normalizados.includes("index.html"));
  assert.ok(normalizados.includes("sub/pasta/arquivo.txt"));
  // Sem metadados do macOS (AppleDouble).
  assert.ok(!nomes.some((n) => path.posix.basename(n).startsWith("._")));
});

for (const [descricao, arquivos] of [
  [".env na raiz", { "index.html": "x", ".env": "SEGREDO=1" }],
  [".env em subpasta", { "index.html": "x", "a/b/.env": "SEGREDO=1" }],
  [".env.local", { "index.html": "x", ".env.local": "SEGREDO=1" }],
  ["teste do projeto (.test.ts)", { "index.html": "x", "src/a.test.ts": "test()" }],
  [".turbo em subpasta", { "index.html": "x", "a/.turbo/log.txt": "log" }],
]) {
  test(`recusa pasta com ${descricao} e não gera nada`, (t) => {
    const { base, destino, resultado } = cenario(arquivos);
    t.after(() => fs.rmSync(base, { recursive: true, force: true }));
    assert.notEqual(resultado.status, 0);
    assert.match(resultado.stderr, /recusad/);
    assert.ok(!fs.existsSync(destino));
    assert.ok(!fs.existsSync(`${destino}.sha256`));
  });
}

test("aceita .env.example (modelo sem segredos)", (t) => {
  const { base, resultado } = cenario({ "index.html": "x", ".env.example": "A=" });
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  assert.equal(resultado.status, 0, resultado.stderr);
});

test("aceita .test.ts dentro de node_modules (o zod publica os testes dele)", (t) => {
  const { base, resultado } = cenario(
    {
      "package.json": "{}",
      "src/servidor.ts": "",
      "node_modules/.pnpm/zod@4/node_modules/zod/src/v3/tests/a.test.ts": "",
    },
    "site-api",
  );
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  assert.equal(resultado.status, 0, resultado.stderr);
});

test("recusa .env dentro de node_modules", (t) => {
  const { base, resultado } = cenario(
    { "package.json": "{}", "src/servidor.ts": "", "node_modules/pacote/.env": "A=1" },
    "site-api",
  );
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  assert.notEqual(resultado.status, 0);
});

test("recusa unidade desconhecida", (t) => {
  const { base, resultado } = cenario({ "index.html": "x" }, "outro");
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  assert.notEqual(resultado.status, 0);
});

test("confere o conteúdo mínimo da unidade (contracts/publicar.md, receber passo 5)", (t) => {
  const semIndex = cenario({ "outra.html": "x" }, "precifica");
  const api = cenario({ "package.json": "{}", "src/servidor.ts": "", "node_modules/zod/index.js": "" }, "site-api");
  const apiIncompleta = cenario({ "package.json": "{}" }, "site-api");
  t.after(() => {
    for (const c of [semIndex, api, apiIncompleta]) fs.rmSync(c.base, { recursive: true, force: true });
  });
  assert.notEqual(semIndex.resultado.status, 0);
  assert.equal(api.resultado.status, 0, api.resultado.stderr);
  assert.notEqual(apiIncompleta.resultado.status, 0);
});

test("reciboja: exige index.html, privacidade/, termos/ e 404.html (spec 006, contracts/publicacao.md)", (t) => {
  const completo = {
    "index.html": "x",
    "privacidade/index.html": "x",
    "termos/index.html": "x",
    "404.html": "x",
    "fontes/Inter-Regular.ttf": "x",
  };
  const ok = cenario(completo, "reciboja");
  const faltando = ["index.html", "privacidade/index.html", "termos/index.html", "404.html"].map((item) => {
    const arquivos = { ...completo };
    delete arquivos[item];
    return [item, cenario(arquivos, "reciboja")];
  });
  t.after(() => {
    for (const c of [ok, ...faltando.map(([, c]) => c)]) fs.rmSync(c.base, { recursive: true, force: true });
  });
  assert.equal(ok.resultado.status, 0, ok.resultado.stderr);
  assert.ok(fs.existsSync(`${ok.destino}.sha256`));
  for (const [item, c] of faltando) {
    assert.notEqual(c.resultado.status, 0, `sem ${item}`);
    assert.match(c.resultado.stderr, new RegExp(`${item.replace(".", "\\.")} \\(conteúdo mínimo ausente\\)`));
    assert.ok(!fs.existsSync(c.destino));
  }
});

test("orcapro: exige index.html, privacidade/, termos/ e 404.html (spec 007, contracts/publicacao.md)", (t) => {
  const completo = {
    "index.html": "x",
    "privacidade/index.html": "x",
    "termos/index.html": "x",
    "404.html": "x",
    "fontes/Inter-Regular.ttf": "x",
  };
  const ok = cenario(completo, "orcapro");
  const faltando = ["index.html", "privacidade/index.html", "termos/index.html", "404.html"].map((item) => {
    const arquivos = { ...completo };
    delete arquivos[item];
    return [item, cenario(arquivos, "orcapro")];
  });
  t.after(() => {
    for (const c of [ok, ...faltando.map(([, c]) => c)]) fs.rmSync(c.base, { recursive: true, force: true });
  });
  assert.equal(ok.resultado.status, 0, ok.resultado.stderr);
  assert.ok(fs.existsSync(`${ok.destino}.sha256`));
  for (const [item, c] of faltando) {
    assert.notEqual(c.resultado.status, 0, `sem ${item}`);
    assert.match(c.resultado.stderr, new RegExp(`${item.replace(".", "\\.")} \\(conteúdo mínimo ausente\\)`));
    assert.ok(!fs.existsSync(c.destino));
  }
});

test("printcost: exige index.html e 404.html (spec 008, contracts/publicacao.md)", (t) => {
  const completo = { "index.html": "x", "404.html": "x", "como-funciona/index.html": "x" };
  const ok = cenario(completo, "printcost");
  const faltando = ["index.html", "404.html"].map((item) => {
    const arquivos = { ...completo };
    delete arquivos[item];
    return [item, cenario(arquivos, "printcost")];
  });
  t.after(() => {
    for (const c of [ok, ...faltando.map(([, c]) => c)]) fs.rmSync(c.base, { recursive: true, force: true });
  });
  assert.equal(ok.resultado.status, 0, ok.resultado.stderr);
  assert.ok(fs.existsSync(`${ok.destino}.sha256`));
  for (const [item, c] of faltando) {
    assert.notEqual(c.resultado.status, 0, `sem ${item}`);
    assert.match(c.resultado.stderr, new RegExp(`${item.replace(".", "\\.")} \\(conteúdo mínimo ausente\\)`));
    assert.ok(!fs.existsSync(c.destino));
  }
});

test("lucromarket: exige os cinco arquivos obrigatórios (spec 009, contracts/publicacao.md)", (t) => {
  const obrigatorios = ["index.html", "404.html", "perguntas-frequentes/index.html", "privacidade/index.html", "termos/index.html"];
  const completo = Object.fromEntries([...obrigatorios, "_next/static/a.js"].map((nome) => [nome, "x"]));
  const ok = cenario(completo, "lucromarket");
  const faltando = obrigatorios.map((item) => {
    const arquivos = { ...completo };
    delete arquivos[item];
    return [item, cenario(arquivos, "lucromarket")];
  });
  t.after(() => {
    for (const c of [ok, ...faltando.map(([, c]) => c)]) fs.rmSync(c.base, { recursive: true, force: true });
  });
  assert.equal(ok.resultado.status, 0, ok.resultado.stderr);
  assert.ok(fs.existsSync(`${ok.destino}.sha256`));
  for (const [item, c] of faltando) {
    assert.notEqual(c.resultado.status, 0, `sem ${item}`);
    assert.match(c.resultado.stderr, new RegExp(`${item.replace(".", "\\.")} \\(conteúdo mínimo ausente\\)`));
    assert.ok(!fs.existsSync(c.destino));
  }
});

test("recusa link simbólico que aponta para fora da pasta", (t) => {
  const base = pastaTemporaria();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const pasta = path.join(base, "pacote");
  escrever(pasta, { "index.html": "x" });
  fs.symlinkSync("../../fora", path.join(pasta, "link"));
  const resultado = empacotar("site", pasta, path.join(base, "site.tar.gz"));
  assert.notEqual(resultado.status, 0);
  assert.match(resultado.stderr, /recusad/);
});

test("recusa link que escapa através de outro link e link quebrado", (t) => {
  const base = pastaTemporaria();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const pasta = path.join(base, "pacote");
  escrever(pasta, { "index.html": "x" });
  fs.symlinkSync(".", path.join(pasta, "l"));
  fs.symlinkSync("l/..", path.join(pasta, "m"));
  const escapa = empacotar("site", pasta, path.join(base, "a.tar.gz"));
  assert.notEqual(escapa.status, 0);
  assert.match(escapa.stderr, /m \(link para fora/);

  fs.rmSync(path.join(pasta, "m"));
  fs.symlinkSync("nao-existe", path.join(pasta, "quebrado"));
  const quebrado = empacotar("site", pasta, path.join(base, "b.tar.gz"));
  assert.notEqual(quebrado.status, 0);
  assert.match(quebrado.stderr, /quebrado \(link quebrado\)/);
});

test("aceita link simbólico relativo para dentro da pasta (node_modules do pnpm)", (t) => {
  const base = pastaTemporaria();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const pasta = path.join(base, "pacote");
  escrever(pasta, {
    "package.json": "{}",
    "src/servidor.ts": "",
    "node_modules/.pnpm/zod@4/node_modules/zod/index.js": "",
  });
  fs.symlinkSync(".pnpm/zod@4/node_modules/zod", path.join(pasta, "node_modules", "zod"));
  const resultado = empacotar("site-api", pasta, path.join(base, "site-api.tar.gz"));
  assert.equal(resultado.status, 0, resultado.stderr);
});

test("site-api: deixa fora o link do pnpm deploy para o próprio workspace", (t) => {
  const base = pastaTemporaria();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const pasta = path.join(base, "pacote");
  escrever(pasta, { "package.json": "{}", "src/servidor.ts": "", "node_modules/zod/index.js": "" });
  const workspace = path.join(pasta, "node_modules", ".pnpm", "node_modules", "@nativcode");
  fs.mkdirSync(workspace, { recursive: true });
  fs.symlinkSync("../../../../../../monorepo/apps/site/api", path.join(workspace, "site-api"));
  const destino = path.join(base, "site-api.tar.gz");

  const resultado = empacotar("site-api", pasta, destino);
  assert.equal(resultado.status, 0, resultado.stderr);
  const nomes = spawnSync("tar", ["-tzf", destino], { encoding: "utf8" }).stdout;
  assert.ok(!nomes.includes("@nativcode"), nomes);
  assert.ok(nomes.includes("node_modules/zod/index.js"));

  // O mesmo link em outra unidade continua recusado.
  escrever(pasta, { "index.html": "x" });
  assert.notEqual(empacotar("site", pasta, path.join(base, "site.tar.gz")).status, 0);
});

test("vínculos físicos viram arquivos comuns no pacote (o servidor recusa entradas de vínculo)", (t) => {
  // No Linux, o pnpm liga arquivos de conteúdo igual ao mesmo arquivo do store (ex.: os
  // .d.ts de dist/cjs e dist/esm do nodemailer); o tar grava o segundo como "link to".
  const base = pastaTemporaria();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const pasta = path.join(base, "pacote");
  escrever(pasta, {
    "package.json": "{}",
    "src/servidor.ts": "",
    "node_modules/pkg/dist/esm/index.d.ts": "export {};\n",
  });
  fs.mkdirSync(path.join(pasta, "node_modules/pkg/dist/cjs"), { recursive: true });
  fs.linkSync(
    path.join(pasta, "node_modules/pkg/dist/esm/index.d.ts"),
    path.join(pasta, "node_modules/pkg/dist/cjs/index.d.ts"),
  );
  fs.symlinkSync("pkg", path.join(pasta, "node_modules", "atalho"));
  const destino = path.join(base, "site-api.tar.gz");

  const resultado = empacotar("site-api", pasta, destino);
  assert.equal(resultado.status, 0, resultado.stderr);
  const detalhes = spawnSync("tar", ["-tvzf", destino], { encoding: "utf8" }).stdout;
  assert.doesNotMatch(detalhes, /^h/m, detalhes);
  assert.doesNotMatch(detalhes, / link to /, detalhes);

  const extraido = path.join(base, "extraido");
  fs.mkdirSync(extraido);
  assert.equal(spawnSync("tar", ["-xzf", destino, "-C", extraido]).status, 0);
  for (const lado of ["esm", "cjs"]) {
    const arquivo = path.join(extraido, `node_modules/pkg/dist/${lado}/index.d.ts`);
    assert.equal(fs.readFileSync(arquivo, "utf8"), "export {};\n");
    assert.equal(fs.lstatSync(arquivo).nlink, 1);
  }
  // Links simbólicos continuam links, com o alvo original.
  assert.equal(fs.readlinkSync(path.join(extraido, "node_modules/atalho")), "pkg");
  // A pasta de origem não é alterada.
  assert.equal(fs.statSync(path.join(pasta, "node_modules/pkg/dist/cjs/index.d.ts")).nlink, 2);
});
