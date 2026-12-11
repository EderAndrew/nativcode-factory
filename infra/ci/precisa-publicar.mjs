#!/usr/bin/env node
// A unidade mudou desde a versão no ar? (spec 005, research §2; contracts/workflow.md)
//
//   node infra/ci/precisa-publicar.mjs <unidade> <commit-no-ar|-> <commit> [--forcar]
//
// Roda na raiz do checkout (com histórico: `fetch-depth: 0`). Imprime `sim: <motivo>` ou
// `não: <motivo>` e, quando $GITHUB_OUTPUT existe, acrescenta `publicar=true|false`.
//
// Publica quando: não há versão no ar; o commit no ar não está no histórico do commit a
// publicar; `--forcar` (workflow_dispatch acao=publicar); ou `git diff` entre os dois toca
// a pasta da unidade, a pasta de uma dependência `workspace:` dela (de produção ou de
// desenvolvimento, inclusive as indiretas), um arquivo da raiz que muda o build de todos
// ou a própria automação. Dependências `workspace:` entre aplicações (`apps/…`) não
// contam: o site declara o site-api só para os E2E.
//
// Códigos: 0 decidiu; 2 pedido recusado; 1 erro (git, package.json).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const UNIDADES = {
  site: "apps/site/web",
  "site-api": "apps/site/api",
  precifica: "apps/precifica/web",
  reciboja: "apps/reciboja/web",
  orcapro: "apps/orcapro/web",
  printcost: "apps/printcost/web",
  lucromarket: "apps/lucromarket/web",
};

/** Arquivos da raiz que mudam o build ou a publicação de todas as unidades. */
const ARQUIVOS_DA_RAIZ = ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".nvmrc", "turbo.json"];
const PASTAS_DE_TODAS = ["infra/", ".github/workflows/"];

/** Mesmas profundidades dos globs do pnpm-workspace.yaml. */
const GLOBS_DO_WORKSPACE = [["apps", 2], ["packages/shared", 1], ["packages/products", 2]];

const COMMIT = /^[0-9a-f]{40}$/;

function recusar(mensagem) {
  console.error(`precisa-publicar: pedido recusado: ${mensagem}`);
  console.error("uso: precisa-publicar.mjs <site|site-api|precifica|reciboja|orcapro|printcost|lucromarket> <commit-no-ar|-> <commit> [--forcar]");
  process.exit(2);
}

function falhar(mensagem) {
  console.error(`precisa-publicar: ${mensagem}`);
  process.exit(1);
}

function git(...args) {
  return spawnSync("git", args, { encoding: "utf8" });
}

/** Nome do pacote → pasta (relativa à raiz) de cada pacote do workspace. */
function pacotesDoWorkspace(raiz) {
  const pastas = new Map();
  for (const [inicio, profundidade] of GLOBS_DO_WORKSPACE) {
    let nivel = [inicio];
    for (let i = 0; i < profundidade; i++) {
      nivel = nivel.flatMap((pasta) => {
        const absoluta = path.join(raiz, pasta);
        if (!fs.statSync(absoluta, { throwIfNoEntry: false })?.isDirectory()) return [];
        return fs
          .readdirSync(absoluta, { withFileTypes: true })
          .filter((e) => e.isDirectory())
          .map((e) => path.posix.join(pasta, e.name));
      });
    }
    for (const pasta of nivel) {
      const manifesto = lerManifesto(raiz, pasta);
      if (manifesto?.name) pastas.set(manifesto.name, pasta);
    }
  }
  return pastas;
}

function lerManifesto(raiz, pasta) {
  const arquivo = path.join(raiz, pasta, "package.json");
  if (!fs.existsSync(arquivo)) return null;
  try {
    return JSON.parse(fs.readFileSync(arquivo, "utf8"));
  } catch (erro) {
    falhar(`${pasta}/package.json inválido: ${erro.message}`);
  }
}

/** Pastas da unidade e de suas dependências `workspace:` (indiretas incluídas), sem apps. */
function pastasDaUnidade(raiz, pastaDaUnidade) {
  const pacotes = pacotesDoWorkspace(raiz);
  const pastas = new Set([pastaDaUnidade]);
  const pendentes = [pastaDaUnidade];
  while (pendentes.length > 0) {
    const manifesto = lerManifesto(raiz, pendentes.pop());
    if (!manifesto) continue;
    const dependencias = { ...manifesto.dependencies, ...manifesto.devDependencies };
    for (const [nome, versao] of Object.entries(dependencias)) {
      if (typeof versao !== "string" || !versao.startsWith("workspace:")) continue;
      const pasta = pacotes.get(nome);
      if (!pasta) falhar(`dependência workspace: sem pacote no workspace: ${nome}`);
      if (pasta.startsWith("apps/") || pastas.has(pasta)) continue;
      pastas.add(pasta);
      pendentes.push(pasta);
    }
  }
  return [...pastas].sort();
}

function decidir(unidade, noAr, commit, forcar) {
  if (git("cat-file", "-e", `${commit}^{commit}`).status !== 0) {
    falhar(`commit a publicar não encontrado no repositório: ${commit}`);
  }
  if (forcar) return [true, "pedido manual (workflow_dispatch acao=publicar)"];
  if (noAr === "-") return [true, "nenhuma versão no ar"];
  if (git("merge-base", "--is-ancestor", noAr, commit).status !== 0) {
    return [true, `commit no ar ${noAr} fora do histórico de ${commit}`];
  }

  const diff = git("diff", "--name-only", `${noAr}..${commit}`);
  if (diff.status !== 0) falhar(`git diff terminou com ${diff.status}: ${diff.stderr.trim()}`);
  const mudados = diff.stdout.split("\n").filter(Boolean);

  const raiz = git("rev-parse", "--show-toplevel").stdout.trim();
  const pastas = pastasDaUnidade(raiz, UNIDADES[unidade]);
  const motivoDe = (arquivo) => {
    if (ARQUIVOS_DA_RAIZ.includes(arquivo)) return "arquivo da raiz";
    if (PASTAS_DE_TODAS.some((p) => arquivo.startsWith(p))) return "automação de publicação";
    const pasta = pastas.find((p) => arquivo.startsWith(`${p}/`));
    if (pasta === UNIDADES[unidade]) return "pasta da unidade";
    if (pasta) return `dependência ${pasta}`;
    return null;
  };
  for (const arquivo of mudados) {
    const motivo = motivoDe(arquivo);
    if (motivo) return [true, `${arquivo} mudou (${motivo}) desde ${noAr}`];
  }
  return [false, `sem mudança desde ${noAr}`];
}

const args = process.argv.slice(2);
const forcar = args.at(3) === "--forcar";
if (args.length !== (forcar ? 4 : 3)) recusar("número de argumentos");
const [unidade, noAr, commit] = args;
if (!Object.hasOwn(UNIDADES, unidade)) recusar(`unidade: ${unidade}`);
if (noAr !== "-" && !COMMIT.test(noAr)) recusar("commit no ar: 40 hexadecimais minúsculos ou -");
if (!COMMIT.test(commit)) recusar("commit: 40 hexadecimais minúsculos");

const [publicar, motivo] = decidir(unidade, noAr, commit, forcar);
console.log(`${publicar ? "sim" : "não"}: ${unidade}: ${motivo}`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `publicar=${publicar}\n`);
