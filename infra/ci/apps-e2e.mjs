#!/usr/bin/env node
// Quais apps web rodam o E2E neste pedido? (ADR 0012)
//
//   node infra/ci/apps-e2e.mjs <base|-> <commit>
//
// Roda na raiz do checkout (com histórico: `fetch-depth: 0`). Com `-` (push na main ou
// workflow_dispatch), todos os apps. Com um commit base (o merge-base do PR com a main),
// usa a mesma regra da publicação (`precisa-publicar.mjs`) para cada app: pasta do app,
// dependências `workspace:`, arquivos da raiz, `infra/` e o workflow. O site entra também
// quando o site-api muda, porque os E2E do site sobem o serviço de envio.
//
// Imprime uma linha por app (`sim:`/`não:`) e, quando $GITHUB_OUTPUT existe, acrescenta
// `matriz=<JSON>` (lista de { unidade, pacote, pasta }) e `vazia=true|false`.
//
// Códigos: 0 decidiu; 2 pedido recusado; 1 erro.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** Apps com E2E, na ordem do workflow. */
const APPS = [
  { unidade: "site", pacote: "@nativcode/site-web", pasta: "apps/site/web" },
  { unidade: "precifica", pacote: "@nativcode/precifica-web", pasta: "apps/precifica/web" },
  { unidade: "reciboja", pacote: "@nativcode/reciboja-web", pasta: "apps/reciboja/web" },
  { unidade: "orcapro", pacote: "@nativcode/orcapro-web", pasta: "apps/orcapro/web" },
  { unidade: "printcost", pacote: "@nativcode/printcost-web", pasta: "apps/printcost/web" },
  { unidade: "lucromarket", pacote: "@nativcode/lucromarket-web", pasta: "apps/lucromarket/web" },
];

/** Unidades sem E2E próprio cujos E2E estão em outro app. */
const TESTADA_POR = { "site-api": "site" };

const COMMIT = /^[0-9a-f]{40}$/;
const PRECISA_PUBLICAR = path.join(import.meta.dirname, "precisa-publicar.mjs");

function recusar(mensagem) {
  console.error(`apps-e2e: pedido recusado: ${mensagem}`);
  console.error("uso: apps-e2e.mjs <base|-> <commit>");
  process.exit(2);
}

function falhar(mensagem) {
  console.error(`apps-e2e: ${mensagem}`);
  process.exit(1);
}

/** A unidade mudou entre `base` e `commit`? [sim, linha impressa pelo precisa-publicar]. */
function mudou(unidade, base, commit) {
  const ambiente = { ...process.env };
  delete ambiente.GITHUB_OUTPUT;
  const r = spawnSync(process.execPath, [PRECISA_PUBLICAR, unidade, base, commit], {
    encoding: "utf8",
    env: ambiente,
  });
  if (r.status !== 0) falhar(`precisa-publicar ${unidade} terminou com ${r.status}: ${r.stderr.trim()}`);
  const linha = r.stdout.trim();
  return [linha.startsWith("sim:"), linha];
}

const args = process.argv.slice(2);
if (args.length !== 2) recusar("número de argumentos");
const [base, commit] = args;
if (base !== "-" && !COMMIT.test(base)) recusar("base: 40 hexadecimais minúsculos ou -");
if (!COMMIT.test(commit)) recusar("commit: 40 hexadecimais minúsculos");

const escolhidos = new Set();
if (base === "-") {
  for (const app of APPS) {
    escolhidos.add(app.unidade);
    console.log(`sim: ${app.unidade}: todos os apps (push na main ou pedido manual)`);
  }
} else {
  for (const [unidade, app] of Object.entries(TESTADA_POR)) {
    const [sim, linha] = mudou(unidade, base, commit);
    if (sim) {
      escolhidos.add(app);
      console.log(`sim: ${app}: E2E do ${unidade} (${linha})`);
    }
  }
  for (const app of APPS) {
    if (escolhidos.has(app.unidade)) continue;
    const [sim, linha] = mudou(app.unidade, base, commit);
    if (sim) escolhidos.add(app.unidade);
    console.log(linha);
  }
}

const matriz = APPS.filter((app) => escolhidos.has(app.unidade));
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `matriz=${JSON.stringify(matriz)}\nvazia=${matriz.length === 0}\n`,
  );
}
