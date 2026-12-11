// Regras de segurança do workflow (spec 005, T044; contracts/workflow.md).
//
// Lê .github/workflows/principal.yml como texto: os segredos só podem aparecer em jobs
// do ambiente `production` (que só roda na `main`), nunca no `verificar`, que também
// roda nos PRs; nenhum `set -x` (imprimiria os valores); permissões só de leitura; sem
// `pull_request_target` (rodaria código de PR com acesso aos segredos).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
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
    "checagens",
    "e2e",
    "escolher-e2e",
    "publicar-lucromarket",
    "publicar-orcapro",
    "publicar-precifica",
    "publicar-printcost",
    "publicar-reciboja",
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
  for (const nome of ["checagens", "escolher-e2e", "e2e", "verificar"]) {
    assert.doesNotMatch(jobs()[nome], /secrets\.|environment:/, `${nome} roda nos PRs: sem segredos`);
  }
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

test("as checagens procuram chaves privadas versionadas", () => {
  assert.match(jobs().checagens, /git grep -nIE -- '-----BEGIN \[A-Z \]\*PRIVATE KEY-----'/);
});

test("as checagens rodam o shellcheck no levantamento (T048)", () => {
  assert.match(jobs().checagens, /^ +run: shellcheck infra\/servidor\/levantamento\.sh$/m);
});

/** Passos compartilhados pelos jobs de publicação (âncora `passos-de-publicacao`). */
function passosDePublicacao() {
  const inicio = texto.indexOf("steps: &passos-de-publicacao");
  assert.ok(inicio >= 0, "âncora passos-de-publicacao não encontrada");
  return texto.slice(inicio, texto.indexOf("\n  publicar-site:\n", inicio));
}

/** Passo (`- name: …` ou `- &ancora`) que contém `trecho`, até o passo seguinte. */
function passoCom(passos, trecho) {
  const posicao = passos.indexOf(trecho);
  assert.ok(posicao >= 0, `passo com ${trecho} não encontrado`);
  const inicio = passos.lastIndexOf("\n      - ", posicao);
  const fim = passos.indexOf("\n      - ", posicao);
  return passos.slice(inicio, fim < 0 ? undefined : fim);
}

test("publicar-site exige a liberação antes de acessar o servidor (T049)", () => {
  const passos = passosDePublicacao();
  const liberacao = passoCom(passos, "name: Liberação do site");
  assert.match(liberacao, /if: env\.UNIDADE == 'site'/, "só o site depende da liberação");
  assert.match(liberacao, /SITE_ENVIO_CONFIRMADO: \$\{\{ vars\.SITE_ENVIO_CONFIRMADO \}\}/);
  assert.match(liberacao, /\[ "\$SITE_ENVIO_CONFIRMADO" != true \]/);
  assert.match(liberacao, /::error::/);
  assert.match(liberacao, /exit 1/);
  assert.match(liberacao, /apps\/site\/web\/scripts\/verify-release\.mjs --envio-confirmado/);
  assert.doesNotMatch(liberacao, /secrets\./, "a liberação não precisa de segredos");
  const ordem = ["name: Liberação do site", "name: Acesso ao servidor", "name: Receber e ativar"];
  const posicoes = ordem.map((nome) => passos.indexOf(nome));
  assert.deepEqual(
    [...posicoes].sort((a, b) => a - b),
    posicoes,
    "a liberação vem antes do acesso ao servidor e do envio",
  );
});

test("publicar-site usa os passos compartilhados (com a liberação)", () => {
  assert.match(jobs()["publicar-site"], /^ {4}steps: \*passos-de-publicacao$/m);
});

// ------------------------------------------------------- ReciboJá (spec 006, T060) ---

test("publicar-reciboja: igual ao publicar-precifica, no ambiente production e grupo próprio", () => {
  const job = jobs()["publicar-reciboja"];
  assert.ok(job, "job publicar-reciboja ausente");
  assert.match(job, /^ {4}needs: verificar$/m);
  assert.match(job, /^ {4}environment: production$/m);
  assert.match(job, /^ {6}group: producao-reciboja$/m);
  assert.match(job, /^ {6}cancel-in-progress: false$/m);
  assert.match(job, /^ {6}UNIDADE: reciboja$/m);
  assert.match(job, /^ {4}steps: \*passos-de-publicacao$/m);
  assert.match(job, /github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /inputs\.unidade == 'todas' \|\| inputs\.unidade == 'reciboja'/);
});

test("workflow_dispatch e reverter aceitam reciboja, orcapro, printcost e lucromarket", () => {
  assert.match(texto, /^ {8}options: \[todas, site, site-api, precifica, reciboja, orcapro, printcost, lucromarket\]$/m);
  const pedido = passoCom(jobs().reverter, "name: Pedido");
  assert.match(pedido, /site \| site-api \| precifica \| reciboja \| orcapro \| printcost \| lucromarket\) ;;/);
});

test("checagens: shellcheck, pacote e artefato do reciboja", () => {
  const verificar = jobs().checagens;
  assert.match(verificar, /^ +run: shellcheck infra\/servidor\/visitas\.sh$/m);
  assert.match(
    verificar,
    /node infra\/ci\/empacotar\.mjs reciboja apps\/reciboja\/web\/out "\$P\/reciboja\/reciboja\.tar\.gz"/,
  );
  assert.match(verificar, /name: pacote-reciboja\n {10}path: \$\{\{ runner\.temp \}\}\/pacotes\/reciboja\//);
});

// -------------------------------------------------------- OrçaPro (spec 007, T075) ---

test("publicar-orcapro: igual ao publicar-reciboja, no ambiente production e grupo próprio", () => {
  const job = jobs()["publicar-orcapro"];
  assert.ok(job, "job publicar-orcapro ausente");
  assert.match(job, /^ {4}needs: verificar$/m);
  assert.match(job, /^ {4}environment: production$/m);
  assert.match(job, /^ {6}group: producao-orcapro$/m);
  assert.match(job, /^ {6}cancel-in-progress: false$/m);
  assert.match(job, /^ {6}UNIDADE: orcapro$/m);
  assert.match(job, /^ {4}steps: \*passos-de-publicacao$/m);
  assert.match(job, /github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /inputs\.unidade == 'todas' \|\| inputs\.unidade == 'orcapro'/);
});

test("checagens: pacote e artefato do orcapro; o script antigo de visitas saiu", () => {
  const verificar = jobs().checagens;
  assert.match(
    verificar,
    /node infra\/ci\/empacotar\.mjs orcapro apps\/orcapro\/web\/out "\$P\/orcapro\/orcapro\.tar\.gz"/,
  );
  assert.match(verificar, /name: pacote-orcapro\n {10}path: \$\{\{ runner\.temp \}\}\/pacotes\/orcapro\//);
  assert.doesNotMatch(texto, /visitas-reciboja/);
});

// ------------------------------------------------------ PrintCost (spec 008, T056) ---

test("publicar-printcost: igual ao publicar-orcapro, no ambiente production e grupo próprio", () => {
  const job = jobs()["publicar-printcost"];
  assert.ok(job, "job publicar-printcost ausente");
  assert.match(job, /^ {4}needs: verificar$/m);
  assert.match(job, /^ {4}environment: production$/m);
  assert.match(job, /^ {6}group: producao-printcost$/m);
  assert.match(job, /^ {6}cancel-in-progress: false$/m);
  assert.match(job, /^ {6}UNIDADE: printcost$/m);
  assert.match(job, /^ {4}steps: \*passos-de-publicacao$/m);
  assert.match(job, /github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /inputs\.unidade == 'todas' \|\| inputs\.unidade == 'printcost'/);
});

test("checagens: pacote e artefato do printcost", () => {
  const verificar = jobs().checagens;
  assert.match(
    verificar,
    /node infra\/ci\/empacotar\.mjs printcost apps\/printcost\/web\/out "\$P\/printcost\/printcost\.tar\.gz"/,
  );
  assert.match(verificar, /name: pacote-printcost\n {10}path: \$\{\{ runner\.temp \}\}\/pacotes\/printcost\//);
});

test("e2e: desempenho do PrintCost num passo próprio, depois do E2E do app", () => {
  const e2eJob = jobs().e2e;
  const e2e = passoCom(e2eJob, "name: E2E");
  assert.match(e2e, /^ {10}E2E_SEM_DESEMPENHO: "1"$/m);
  const desempenho = passoCom(e2eJob, "name: Desempenho do PrintCost");
  assert.match(desempenho, /if: matrix\.app\.unidade == 'printcost'$/m);
  assert.match(
    desempenho,
    /run: pnpm --filter @nativcode\/printcost-web exec playwright test e2e\/desempenho\.spec\.ts --workers=1$/m,
  );
  assert.ok(e2eJob.indexOf("name: E2E") < e2eJob.indexOf("name: Desempenho do PrintCost"));
});

// ---------------------------------------------------- LucroMarket (spec 009, T057) ---

test("publicar-lucromarket: igual ao publicar-printcost, no ambiente production e grupo próprio", () => {
  const job = jobs()["publicar-lucromarket"];
  assert.ok(job, "job publicar-lucromarket ausente");
  assert.match(job, /^ {4}needs: verificar$/m);
  assert.match(job, /^ {4}environment: production$/m);
  assert.match(job, /^ {6}group: producao-lucromarket$/m);
  assert.match(job, /^ {6}cancel-in-progress: false$/m);
  assert.match(job, /^ {6}UNIDADE: lucromarket$/m);
  assert.match(job, /^ {4}steps: \*passos-de-publicacao$/m);
  assert.match(job, /github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /inputs\.unidade == 'todas' \|\| inputs\.unidade == 'lucromarket'/);
});

test("checagens: pacote e artefato do lucromarket", () => {
  const verificar = jobs().checagens;
  assert.match(
    verificar,
    /node infra\/ci\/empacotar\.mjs lucromarket apps\/lucromarket\/web\/out "\$P\/lucromarket\/lucromarket\.tar\.gz"/,
  );
  assert.match(verificar, /name: pacote-lucromarket\n {10}path: \$\{\{ runner\.temp \}\}\/pacotes\/lucromarket\//);
});

test("e2e: desempenho do LucroMarket num passo próprio, depois do E2E do app", () => {
  const e2eJob = jobs().e2e;
  const desempenho = passoCom(e2eJob, "name: Desempenho do LucroMarket");
  assert.match(desempenho, /if: matrix\.app\.unidade == 'lucromarket'$/m);
  assert.match(
    desempenho,
    /run: pnpm --filter @nativcode\/lucromarket-web exec playwright test e2e\/desempenho\.spec\.ts --workers=1$/m,
  );
  assert.ok(e2eJob.indexOf("name: E2E") < e2eJob.indexOf("name: Desempenho do LucroMarket"));
});

test("ssh da publicação tenta a conexão até 3 vezes (perda intermitente na rede até o VPS)", () => {
  const configuracao = texto.slice(texto.indexOf("Host producao"), texto.indexOf("EOF", texto.indexOf("Host producao")));
  assert.match(configuracao, /^ +ConnectTimeout 20$/m);
  assert.match(configuracao, /^ +ConnectionAttempts 3$/m);
  assert.match(configuracao, /^ +BatchMode yes$/m);
});

// ------------------------------------------------- E2E por app (ADR 0012) ---

/** Script de um passo `run: |`, sem o recuo do YAML. */
function scriptDo(passo) {
  const linhas = passo.slice(passo.indexOf("run: |") + "run: |".length).split("\n").slice(1);
  const recuo = /^ */.exec(linhas[0])[0].length;
  return linhas.map((l) => l.slice(recuo)).join("\n");
}

test("checagens não rodam E2E nem instalam navegador", () => {
  assert.doesNotMatch(jobs().checagens, /playwright|test:e2e/);
});

test("escolher-e2e: histórico completo; em PR compara com o merge-base, senão todos", () => {
  const job = jobs()["escolher-e2e"];
  assert.match(job, /^ {10}fetch-depth: 0$/m);
  assert.match(job, /^ {6}matriz: \$\{\{ steps\.apps\.outputs\.matriz \}\}$/m);
  assert.match(job, /^ {6}vazia: \$\{\{ steps\.apps\.outputs\.vazia \}\}$/m);
  const passo = passoCom(job, "name: Apps com E2E");
  assert.match(passo, /^ +base=-$/m);
  assert.match(passo, /if \[ "\$GITHUB_EVENT_NAME" = pull_request \]; then/);
  assert.match(passo, /base=\$\(git merge-base HEAD "origin\/\$GITHUB_BASE_REF"\)/);
  assert.match(passo, /node infra\/ci\/apps-e2e\.mjs "\$base" "\$GITHUB_SHA"/);
});

test("todo app com Playwright está na lista do apps-e2e.mjs", () => {
  const raiz = path.join(import.meta.dirname, "..", "..");
  const script = fs.readFileSync(path.join(import.meta.dirname, "apps-e2e.mjs"), "utf8");
  const apps = fs
    .readdirSync(path.join(raiz, "apps"))
    .filter((produto) => fs.existsSync(path.join(raiz, "apps", produto, "web", "playwright.config.ts")));
  assert.ok(apps.length >= 5, "apps com Playwright não encontrados");
  for (const produto of apps) {
    const pacote = JSON.parse(fs.readFileSync(path.join(raiz, "apps", produto, "web", "package.json"), "utf8")).name;
    assert.match(script, new RegExp(`pacote: "${pacote}", pasta: "apps/${produto}/web"`), produto);
  }
});

test("e2e: um runner por app, sem parar os outros, sobre o pacote conferido", () => {
  const job = jobs().e2e;
  assert.match(job, /^ {4}needs: \[checagens, escolher-e2e\]$/m);
  assert.match(job, /^ {4}if: needs\.escolher-e2e\.outputs\.vazia == 'false'$/m);
  assert.match(job, /^ {6}fail-fast: false$/m);
  assert.match(job, /^ {8}app: \$\{\{ fromJSON\(needs\.escolher-e2e\.outputs\.matriz\) \}\}$/m);
  assert.match(job, /name: pacote-\$\{\{ matrix\.app\.unidade \}\}/);
  const pacote = scriptDo(passoCom(job, "name: Pacote que será publicado"));
  assert.ok(pacote.indexOf("sha256sum -c") >= 0 && pacote.indexOf("sha256sum -c") < pacote.indexOf("tar -xzf"));
  assert.match(pacote, /tar -xzf "\$P\/\$UNIDADE\.tar\.gz" -C "\$PASTA\/out"/);
  assert.match(passoCom(job, "name: E2E"), /run: pnpm --filter "\$PACOTE" test:e2e$/m);
  assert.doesNotMatch(job, /pnpm build|turbo run/, "sem refazer o build");
});

test("verificar junta checagens, escolha e E2E; roda mesmo com falha", () => {
  const job = jobs().verificar;
  assert.match(job, /^ {4}needs: \[checagens, escolher-e2e, e2e\]$/m);
  assert.match(job, /^ {4}if: \$\{\{ !cancelled\(\) && /m);
});

test("verificar: sucesso só com tudo certo ou E2E pulado por falta de app", () => {
  const script = scriptDo(passoCom(jobs().verificar, "name: Checagens e E2E"));
  const casos = [
    [["success", "success", "success", "false"], 0],
    [["success", "success", "skipped", "true"], 0],
    [["success", "success", "skipped", "false"], 1],
    [["success", "success", "failure", "false"], 1],
    [["success", "success", "cancelled", "false"], 1],
    [["failure", "success", "skipped", "false"], 1],
    [["failure", "success", "skipped", "true"], 1],
    [["success", "failure", "skipped", ""], 1],
  ];
  for (const [[CHECAGENS, ESCOLHA, E2E, SEM_APPS], esperado] of casos) {
    const r = spawnSync("bash", ["-eo", "pipefail", "-c", script], {
      encoding: "utf8",
      env: { PATH: process.env.PATH, CHECAGENS, ESCOLHA, E2E, SEM_APPS },
    });
    assert.equal(r.status, esperado, `${CHECAGENS} ${ESCOLHA} ${E2E} ${SEM_APPS}: ${r.stderr}`);
  }
});

test("a publicação continua dependendo do verificar", () => {
  for (const [nome, corpo] of Object.entries(jobs())) {
    if (!nome.startsWith("publicar-")) continue;
    assert.match(corpo, /^ {4}needs: (verificar|\[verificar, publicar-site-api\])$/m, nome);
  }
});
