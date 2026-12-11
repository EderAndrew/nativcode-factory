// Testes de infra/ci/apps-e2e.mjs (ADR 0012).
//
// Cada teste monta um repositório git temporário com os package.json dos apps (as mesmas
// dependências `workspace:` de hoje), faz um commit com a mudança do cenário e pergunta
// quais apps rodam o E2E em relação ao commit base.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SCRIPT = path.join(import.meta.dirname, "apps-e2e.mjs");
const TODOS = ["site", "precifica", "reciboja", "orcapro", "printcost", "lucromarket"];

const pacote = (name, devDependencies = {}, dependencies = {}) =>
  `${JSON.stringify({ name, private: true, dependencies, devDependencies }, null, 2)}\n`;

const comuns = {
  "@nativcode/eslint-config": "workspace:*",
  "@nativcode/shared-csp-estatica": "workspace:*",
  "@nativcode/typescript-config": "workspace:*",
};

const ESTRUTURA = {
  "package.json": pacote("nativcode-factory"),
  "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
  "pnpm-workspace.yaml": "packages:\n  - apps/*/*\n  - packages/shared/*\n",
  ".nvmrc": "24\n",
  "turbo.json": "{}\n",
  "README.md": "# repo\n",
  "apps/site/web/package.json": pacote("@nativcode/site-web", {
    ...comuns,
    "@nativcode/site-api": "workspace:*",
  }),
  "apps/site/web/src/page.tsx": "site\n",
  "apps/site/api/package.json": pacote("@nativcode/site-api", {
    "@nativcode/eslint-config": "workspace:*",
    "@nativcode/typescript-config": "workspace:*",
  }),
  "apps/site/api/src/servidor.ts": "api\n",
  "apps/precifica/web/package.json": pacote(
    "@nativcode/precifica-web",
    { "@nativcode/eslint-config": "workspace:*" },
    { "@nativcode/shared-csp-estatica": "workspace:^" },
  ),
  "apps/precifica/web/src/page.tsx": "precifica\n",
  "apps/reciboja/web/package.json": pacote("@nativcode/reciboja-web", comuns),
  "apps/reciboja/web/src/page.tsx": "reciboja\n",
  "apps/orcapro/web/package.json": pacote("@nativcode/orcapro-web", comuns),
  "apps/orcapro/web/src/page.tsx": "orcapro\n",
  "apps/printcost/web/package.json": pacote("@nativcode/printcost-web", comuns),
  "apps/printcost/web/src/page.tsx": "printcost\n",
  "apps/lucromarket/web/package.json": pacote("@nativcode/lucromarket-web", comuns),
  "apps/lucromarket/web/src/page.tsx": "lucromarket\n",
  "packages/shared/eslint-config/package.json": pacote("@nativcode/eslint-config"),
  "packages/shared/typescript-config/package.json": pacote("@nativcode/typescript-config"),
  "packages/shared/csp-estatica/package.json": pacote("@nativcode/shared-csp-estatica", {
    "@nativcode/eslint-config": "workspace:*",
  }),
  "packages/shared/csp-estatica/src/csp.mjs": "export {};\n",
  "specs/008/spec.md": "# spec\n",
};

function git(repo, ...args) {
  const r = spawnSync(
    "git",
    ["-c", "user.name=Teste", "-c", "user.email=ci@exemplo.test", "-c", "commit.gpgsign=false", ...args],
    { cwd: repo, encoding: "utf8" },
  );
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}

function commitar(repo, arquivos, mensagem) {
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const destino = path.join(repo, nome);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, conteudo);
  }
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "--allow-empty", "-m", mensagem);
  return git(repo, "rev-parse", "HEAD");
}

function repositorio(t) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "apps-e2e-"));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  git(repo, "init", "-q", "-b", "main");
  return { repo, base: commitar(repo, ESTRUTURA, "base") };
}

/** Roda o script; devolve o resultado e o que foi gravado em $GITHUB_OUTPUT. */
function perguntar(t, repo, args) {
  const saida = path.join(repo, "..", `${path.basename(repo)}-output`);
  t.after(() => fs.rmSync(saida, { force: true }));
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: saida },
  });
  const gravado = fs.existsSync(saida) ? fs.readFileSync(saida, "utf8") : "";
  return { ...r, gravado };
}

function lerSaida(gravado) {
  const linhas = Object.fromEntries(
    gravado
      .split("\n")
      .filter(Boolean)
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
  return { matriz: JSON.parse(linhas.matriz), vazia: linhas.vazia };
}

/** Apps escolhidos depois de um commit com `arquivos`. */
function escolhidos(t, arquivos) {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, arquivos, "mudança");
  const r = perguntar(t, repo, [base, commit]);
  assert.equal(r.status, 0, r.stderr);
  return lerSaida(r.gravado).matriz.map((app) => app.unidade);
}

test("sem base (push na main ou pedido manual): todos os apps, com pacote e pasta", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(t, repo, ["-", base]);
  assert.equal(r.status, 0, r.stderr);
  const { matriz, vazia } = lerSaida(r.gravado);
  assert.deepEqual(
    matriz.map((app) => app.unidade),
    TODOS,
  );
  assert.equal(vazia, "false");
  assert.deepEqual(matriz[4], {
    unidade: "printcost",
    pacote: "@nativcode/printcost-web",
    pasta: "apps/printcost/web",
  });
  assert.deepEqual(matriz[5], {
    unidade: "lucromarket",
    pacote: "@nativcode/lucromarket-web",
    pasta: "apps/lucromarket/web",
  });
  for (const app of matriz) assert.equal(app.pasta, `apps/${app.unidade}/web`);
});

test("só um app mudou: só ele", (t) => {
  assert.deepEqual(escolhidos(t, { "apps/printcost/web/src/page.tsx": "novo\n" }), ["printcost"]);
  assert.deepEqual(escolhidos(t, { "apps/orcapro/web/src/page.tsx": "novo\n" }), ["orcapro"]);
  assert.deepEqual(escolhidos(t, { "apps/lucromarket/web/src/page.tsx": "novo\n" }), ["lucromarket"]);
});

test("site-api mudou: entra o site (os E2E do site sobem o serviço de envio)", (t) => {
  assert.deepEqual(escolhidos(t, { "apps/site/api/src/servidor.ts": "novo\n" }), ["site"]);
});

test("pacote compartilhado: os apps que dependem dele", (t) => {
  assert.deepEqual(escolhidos(t, { "packages/shared/csp-estatica/src/csp.mjs": "novo\n" }), TODOS);
  assert.deepEqual(escolhidos(t, { "packages/shared/eslint-config/package.json": pacote("@nativcode/eslint-config", { x: "1.0.0" }) }), TODOS);
});

test("raiz, infra/ ou workflow: todos os apps", (t) => {
  assert.deepEqual(escolhidos(t, { "pnpm-lock.yaml": "lockfileVersion: '9.1'\n" }), TODOS);
  assert.deepEqual(escolhidos(t, { "infra/ci/smoke.mjs": "novo\n" }), TODOS);
  assert.deepEqual(escolhidos(t, { ".github/workflows/principal.yml": "name: x\n" }), TODOS);
});

test("só documentação: nenhum app, matriz vazia", (t) => {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, { "specs/008/spec.md": "# nova\n", "README.md": "# outro\n" }, "docs");
  const r = perguntar(t, repo, [base, commit]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(lerSaida(r.gravado), { matriz: [], vazia: "true" });
  assert.match(r.stdout, /^não: printcost: sem mudança/m);
  assert.match(r.stdout, /^não: lucromarket: sem mudança/m);
});

test("pedido inválido: código 2 e nada gravado", (t) => {
  const { repo, base } = repositorio(t);
  for (const args of [[], [base], ["abc", base], [base, "HEAD"], ["-", base, "extra"]]) {
    const r = perguntar(t, repo, args);
    assert.equal(r.status, 2, `args ${JSON.stringify(args)}: ${r.stderr}`);
    assert.equal(r.gravado, "");
  }
});

test("commit inexistente: código 1 e nada gravado", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(t, repo, [base, "0".repeat(40)]);
  assert.equal(r.status, 1);
  assert.equal(r.gravado, "");
});
