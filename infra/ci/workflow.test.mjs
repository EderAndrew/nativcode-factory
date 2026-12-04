// Regras de segurança do workflow (spec 005, T044; contracts/workflow.md).
//
// Lê .github/workflows/principal.yml como texto: os segredos só podem aparecer em jobs
// do ambiente `production` (que só roda na `main`), nunca no `verificar`, que também
// roda nos PRs; nenhum `set -x` (imprimiria os valores); permissões só de leitura; sem
// `pull_request_target` (rodaria código de PR com acesso aos segredos).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ARQUIVO = path.join(import.meta.dirname, "..", "..", ".github", "workflows", "principal.yml");
const texto = fs.readFileSync(ARQUIVO, "utf8");

/** Texto de cada job (`jobs:` → blocos com 2 espaços de recuo). */
function jobs() {
  const corpo = texto.slice(texto.indexOf("\njobs:\n") + "\njobs:\n".length);
  const blocos = {};
  let atual = null;
  for (const linha of corpo.split("\n")) {
    const nome = /^ {2}([a-z][a-z0-9-]*):\s*$/.exec(linha)?.[1];
    if (nome) blocos[(atual = nome)] = "";
    else if (atual) blocos[atual] += `${linha}\n`;
  }
  return blocos;
}

/** Âncoras YAML (`&nome`) cujo trecho cita segredos. */
function ancorasComSegredos() {
  const ancoras = [];
  for (const achado of texto.matchAll(/&([a-z-]+)/g)) {
    // O trecho da âncora vai até a próxima linha com recuo igual ou menor.
    const inicio = texto.lastIndexOf("\n", achado.index) + 1;
    const recuo = /^ */.exec(texto.slice(inicio))[0].length;
    const resto = texto.slice(achado.index).split("\n");
    const trecho = [resto[0]];
    for (const linha of resto.slice(1)) {
      if (linha.trim() !== "" && /^ */.exec(linha)[0].length <= recuo) break;
      trecho.push(linha);
    }
    if (/secrets\./.test(trecho.join("\n"))) ancoras.push(achado[1]);
  }
  return ancoras;
}

test("o workflow tem os jobs esperados", () => {
  assert.deepEqual(Object.keys(jobs()).sort(), [
    "publicar-precifica",
    "publicar-site",
    "publicar-site-api",
    "reverter",
    "verificar",
  ]);
});

test("segredos só em jobs do ambiente production", () => {
  const ancoras = ancorasComSegredos();
  assert.ok(ancoras.length > 0, "nenhum trecho com segredos encontrado (a regra mudou?)");
  for (const [nome, corpo] of Object.entries(jobs())) {
    const usaSegredo =
      /secrets\./.test(corpo) || ancoras.some((a) => new RegExp(`\\*${a}\\b|&${a}\\b`).test(corpo));
    if (usaSegredo) assert.match(corpo, /^ {4}environment: production$/m, `${nome} usa segredos fora de production`);
  }
  assert.doesNotMatch(jobs().verificar, /secrets\.|environment:/, "verificar roda nos PRs: sem segredos");
});

test("segredos não aparecem fora dos jobs (env global ou defaults)", () => {
  const antesDosJobs = texto.slice(0, texto.indexOf("\njobs:\n"));
  assert.doesNotMatch(antesDosJobs, /secrets\./);
});

test("nenhum set -x nem pull_request_target; permissões só de leitura", () => {
  assert.doesNotMatch(texto, /set -[a-wyz]*x/);
  assert.doesNotMatch(texto, /pull_request_target/);
  assert.match(texto, /^permissions:\n {2}contents: read\n/m);
  assert.doesNotMatch(texto, /permissions:\s*write-all|: write\b/);
});

test("o verificar procura chaves privadas versionadas", () => {
  assert.match(jobs().verificar, /git grep -nIE -- '-----BEGIN \[A-Z \]\*PRIVATE KEY-----'/);
});
