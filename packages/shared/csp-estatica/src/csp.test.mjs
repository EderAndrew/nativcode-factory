// Testes de csp-estatica (spec 005, T037; contracts/cabecalhos.md "CSP por página").
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { politica, processarHtml, processarPasta } from "./csp.mjs";

const CLI = path.join(import.meta.dirname, "cli.mjs");
const hash = (/** @type {string} */ texto) => `'sha256-${createHash("sha256").update(texto, "utf8").digest("base64")}'`;

const SCRIPT_A = 'self.__next_f.push([1,"a"])';
const SCRIPT_B = "(()=>{document.documentElement.dataset.tema='claro'})()";
const SCRIPT_MODULO = "import('/x.js')";
const JSON_LD = '{"@context":"https://schema.org","@type":"Organization"}';

/** Página parecida com a do `next build` (exportação estática). */
function pagina({ cabeca = "", corpo = "" } = {}) {
  return [
    '<!DOCTYPE html><html lang="pt-BR"><head>',
    '<meta charSet="utf-8"/>',
    '<meta name="viewport" content="width=device-width, initial-scale=1"/>',
    '<link rel="stylesheet" href="/_next/static/css/a.css"/>',
    '<script src="/_next/static/chunks/a.js" async=""></script>',
    cabeca,
    "<title>Teste</title></head><body>",
    '<main style="color:red">oi</main>',
    `<script>${SCRIPT_A}</script>`,
    corpo,
    "</body></html>",
  ].join("");
}

const POLITICA_SITE = (/** @type {string[]} */ hashes) =>
  [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "upgrade-insecure-requests",
  ].join("; ");

const metaDe = (/** @type {string} */ html) => /<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/.exec(html)?.[1];

describe("politica", () => {
  test("texto exato do contrato, com form-action configurável", () => {
    expect(politica({ hashes: [hash("a")], formAction: "self" })).toBe(POLITICA_SITE([hash("a")]));
    expect(politica({ hashes: [hash("a")], formAction: "none" })).toBe(
      POLITICA_SITE([hash("a")]).replace("form-action 'self'", "form-action 'none'"),
    );
  });

  test("sem hashes, script-src fica só com 'self'", () => {
    expect(politica({ hashes: [], formAction: "self" })).toContain("script-src 'self'; style-src");
  });

  test("form-action inválido → erro", () => {
    // @ts-expect-error valor fora do tipo, de propósito
    expect(() => politica({ hashes: [], formAction: "*" })).toThrow(/form-action/);
  });
});

describe("processarHtml", () => {
  test("hash de cada script inline executável, na ordem, sem repetir", () => {
    const html = pagina({
      cabeca: `<script>${SCRIPT_B}</script><script type="text/javascript">${SCRIPT_A}</script>`,
      corpo: `<script type="module">${SCRIPT_MODULO}</script>`,
    });
    const { hashes } = processarHtml(html, { formAction: "self" });
    expect(hashes).toEqual([hash(SCRIPT_B), hash(SCRIPT_A), hash(SCRIPT_MODULO)]);
  });

  test("JSON-LD, outros tipos de dados e scripts com src ficam de fora", () => {
    const html = pagina({
      cabeca: `<script type="application/ld+json">${JSON_LD}</script><script type="application/json" id="d">{"a":1}</script>`,
      corpo: '<script src="/b.js"></script><script id="_R_" src="/c.js">ignorado</script>',
    });
    expect(processarHtml(html, { formAction: "self" }).hashes).toEqual([hash(SCRIPT_A)]);
  });

  test("o hash é do conteúdo exato entre as tags (espaços, quebras e acentos)", () => {
    const conteudo = "\n  window.x = 'ação';\n";
    const html = pagina({ corpo: `<script id="_R_">${conteudo}</script>` });
    expect(processarHtml(html, { formAction: "self" }).hashes).toContain(hash(conteudo));
  });

  test("insere a <meta> logo depois de <meta charSet=\"utf-8\"/> com a política da página", () => {
    const { html, hashes } = processarHtml(pagina(), { formAction: "self" });
    expect(html).toContain(
      `<meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="${POLITICA_SITE(hashes)}"/><meta name="viewport"`,
    );
    expect(metaDe(html)).toBe(POLITICA_SITE([hash(SCRIPT_A)]));
  });

  test("idempotente: rodar duas vezes dá o mesmo resultado", () => {
    const primeira = processarHtml(pagina({ corpo: `<script>${SCRIPT_B}</script>` }), { formAction: "self" }).html;
    const segunda = processarHtml(primeira, { formAction: "self" }).html;
    expect(segunda).toBe(primeira);
    expect(segunda.match(/Content-Security-Policy/g)).toHaveLength(1);
  });

  test("a <meta> existente na posição é substituída (mudança de form-action)", () => {
    const comSelf = processarHtml(pagina(), { formAction: "self" }).html;
    const comNone = processarHtml(comSelf, { formAction: "none" }).html;
    expect(metaDe(comNone)).toContain("form-action 'none'");
    expect(comNone.match(/Content-Security-Policy/g)).toHaveLength(1);
  });

  test("atributo de evento (on…=) no HTML → erro", () => {
    for (const corpo of ['<button onclick="x()">a</button>', "<img src=a.png onerror=alert(1)>", "<body ONLOAD='x'>"]) {
      expect(() => processarHtml(pagina({ corpo }), { formAction: "self", arquivo: "a.html" })).toThrow(
        /a\.html.*atributo de evento/,
      );
    }
  });

  test("texto parecido com on…= fora de uma tag ou dentro de script não é erro", () => {
    const corpo = '<p>condição on=1 e onda="x"</p><script>var a={onclick:"x"};var b=\' onload="y"\';</script>';
    expect(() => processarHtml(pagina({ corpo }), { formAction: "self" })).not.toThrow();
  });

  test("página sem <meta charSet> → erro", () => {
    const html = pagina().replace('<meta charSet="utf-8"/>', "");
    expect(() => processarHtml(html, { formAction: "self", arquivo: "b.html" })).toThrow(/b\.html.*charSet/);
  });

  test("outra <meta> de CSP fora da posição → erro", () => {
    const html = pagina({
      cabeca: `<meta http-equiv="Content-Security-Policy" content="default-src *"/>`,
    });
    expect(() => processarHtml(html, { formAction: "self", arquivo: "c.html" })).toThrow(/c\.html.*fora da posição/);
  });
});

describe("processarPasta e CLI", () => {
  /** @type {string[]} */
  const pastas = [];
  afterEach(() => {
    for (const pasta of pastas.splice(0)) fs.rmSync(pasta, { recursive: true, force: true });
  });

  function saida() {
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "csp-estatica-"));
    pastas.push(pasta);
    fs.mkdirSync(path.join(pasta, "privacidade"));
    fs.mkdirSync(path.join(pasta, "_next", "static"), { recursive: true });
    fs.writeFileSync(path.join(pasta, "index.html"), pagina({ corpo: `<script>${SCRIPT_B}</script>` }));
    fs.writeFileSync(path.join(pasta, "404.html"), pagina());
    fs.writeFileSync(path.join(pasta, "privacidade", "index.html"), pagina());
    fs.writeFileSync(path.join(pasta, "index.txt"), "<script>não é html</script>");
    fs.writeFileSync(path.join(pasta, "_next", "static", "a.js"), "console.log(1)");
    return pasta;
  }

  test("processa todo **/*.html e conta páginas e hashes distintos", () => {
    const pasta = saida();
    expect(processarPasta(pasta, { formAction: "none" })).toEqual({ paginas: 3, hashes: 2 });
    for (const arquivo of ["index.html", "404.html", "privacidade/index.html"]) {
      expect(metaDe(fs.readFileSync(path.join(pasta, arquivo), "utf8"))).toContain("form-action 'none'");
    }
    expect(fs.readFileSync(path.join(pasta, "index.txt"), "utf8")).toBe("<script>não é html</script>");
  });

  test("CLI: imprime o resumo e é idempotente", () => {
    const pasta = saida();
    const r1 = spawnSync(process.execPath, [CLI, pasta, "--form-action", "self"], { encoding: "utf8" });
    expect(r1.status, r1.stderr).toBe(0);
    expect(r1.stdout.trim()).toBe("csp-estatica: 3 páginas, 2 hashes");
    const antes = fs.readFileSync(path.join(pasta, "index.html"), "utf8");
    const r2 = spawnSync(process.execPath, [CLI, pasta, "--form-action", "self"], { encoding: "utf8" });
    expect(r2.status, r2.stderr).toBe(0);
    expect(fs.readFileSync(path.join(pasta, "index.html"), "utf8")).toBe(antes);
  });

  test("CLI: erro numa página falha sem gravar nenhuma", () => {
    const pasta = saida();
    fs.writeFileSync(path.join(pasta, "ruim.html"), pagina({ corpo: '<a onclick="x()">a</a>' }));
    const antes = fs.readFileSync(path.join(pasta, "index.html"), "utf8");
    const r = spawnSync(process.execPath, [CLI, pasta, "--form-action", "self"], { encoding: "utf8" });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/ruim\.html/);
    expect(fs.readFileSync(path.join(pasta, "index.html"), "utf8")).toBe(antes);
  });

  test("CLI: argumentos inválidos → código 2", () => {
    const pasta = saida();
    for (const args of [
      [],
      [pasta],
      [pasta, "--form-action"],
      [pasta, "--form-action", "*"],
      [pasta, "--form-action", "self", "extra"],
      [path.join(pasta, "nao-existe"), "--form-action", "self"],
    ]) {
      const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
      expect(r.status, `${args.join(" ")}: ${r.stderr}`).toBe(2);
    }
  });

  test("pasta sem nenhuma página HTML → erro", () => {
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "csp-estatica-"));
    pastas.push(pasta);
    expect(() => processarPasta(pasta, { formAction: "self" })).toThrow(/nenhuma página/);
  });
});
