// Testes de infra/ci/precisa-publicar.mjs (spec 005, T019; research §2).
//
// Cada teste monta um repositório git temporário com os package.json do monorepo (as
// mesmas dependências `workspace:` de hoje), faz um commit com a mudança do cenário e
// pergunta se a unidade precisa ser publicada em relação ao commit "no ar".
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SCRIPT = path.join(import.meta.dirname, "precisa-publicar.mjs");
const UNIDADES = ["site", "site-api", "precifica", "reciboja", "orcapro", "printcost", "lucromarket"];

const pacote = (name, devDependencies = {}, dependencies = {}) =>
  `${JSON.stringify({ name, private: true, dependencies, devDependencies }, null, 2)}\n`;

const ESTRUTURA = {
  "package.json": pacote("nativcode-factory"),
  "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
  "pnpm-workspace.yaml": "packages:\n  - apps/*/*\n  - packages/shared/*\n",
  ".nvmrc": "24\n",
  "turbo.json": "{}\n",
  "README.md": "# repo\n",
  "apps/site/web/package.json": pacote("@nativcode/site-web", {
    "@nativcode/eslint-config": "workspace:*",
    // Só para os E2E (README, "Fronteiras"): não deve republicar o site.
    "@nativcode/site-api": "workspace:*",
    "@nativcode/typescript-config": "workspace:*",
  }),
  "apps/site/web/src/page.tsx": "site\n",
  "apps/site/api/package.json": pacote(
    "@nativcode/site-api",
    { "@nativcode/eslint-config": "workspace:*", "@nativcode/typescript-config": "workspace:*" },
    { zod: "4.6.7" },
  ),
  "apps/site/api/src/servidor.ts": "api\n",
  "apps/precifica/web/package.json": pacote(
    "@nativcode/precifica-web",
    { "@nativcode/eslint-config": "workspace:*" },
    { "@nativcode/shared-csp-estatica": "workspace:^" },
  ),
  "apps/precifica/web/src/page.tsx": "precifica\n",
  // As mesmas dependências workspace: do apps/reciboja/web/package.json (spec 006).
  "apps/reciboja/web/package.json": pacote("@nativcode/reciboja-web", {
    "@nativcode/eslint-config": "workspace:*",
    "@nativcode/shared-csp-estatica": "workspace:*",
    "@nativcode/typescript-config": "workspace:*",
  }),
  "apps/reciboja/web/src/page.tsx": "reciboja\n",
  // As mesmas dependências workspace: do apps/orcapro/web/package.json (spec 007).
  "apps/orcapro/web/package.json": pacote("@nativcode/orcapro-web", {
    "@nativcode/eslint-config": "workspace:*",
    "@nativcode/shared-csp-estatica": "workspace:*",
    "@nativcode/typescript-config": "workspace:*",
  }),
  "apps/orcapro/web/src/page.tsx": "orcapro\n",
  // As mesmas dependências workspace: do apps/printcost/web/package.json (spec 008).
  "apps/printcost/web/package.json": pacote("@nativcode/printcost-web", {
    "@nativcode/eslint-config": "workspace:*",
    "@nativcode/shared-csp-estatica": "workspace:*",
    "@nativcode/typescript-config": "workspace:*",
  }),
  "apps/printcost/web/src/page.tsx": "printcost\n",
  // As mesmas dependências workspace: do apps/lucromarket/web/package.json (spec 009).
  "apps/lucromarket/web/package.json": pacote("@nativcode/lucromarket-web", {
    "@nativcode/eslint-config": "workspace:*",
    "@nativcode/shared-csp-estatica": "workspace:*",
    "@nativcode/typescript-config": "workspace:*",
  }),
  "apps/lucromarket/web/src/page.tsx": "lucromarket\n",
  "packages/shared/eslint-config/package.json": pacote("@nativcode/eslint-config"),
  "packages/shared/eslint-config/index.js": "export default [];\n",
  "packages/shared/typescript-config/package.json": pacote("@nativcode/typescript-config"),
  "packages/shared/typescript-config/base.json": "{}\n",
  "packages/shared/csp-estatica/package.json": pacote("@nativcode/shared-csp-estatica", {
    "@nativcode/eslint-config": "workspace:*",
  }),
  "packages/shared/csp-estatica/src/csp.mjs": "export {};\n",
  "packages/shared/sem-uso/package.json": pacote("@nativcode/shared-sem-uso"),
  "packages/shared/sem-uso/index.js": "export {};\n",
  "specs/005/spec.md": "# spec\n",
  "docs/adr/0008.md": "# adr\n",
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

function escrever(repo, arquivos) {
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const destino = path.join(repo, nome);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, conteudo);
  }
}

function commitar(repo, arquivos, mensagem) {
  escrever(repo, arquivos);
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "--allow-empty", "-m", mensagem);
  return git(repo, "rev-parse", "HEAD");
}

/** Repositório com a estrutura base; devolve o commit base (o "no ar"). */
function repositorio(t) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "precisa-publicar-"));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  git(repo, "init", "-q", "-b", "main");
  return { repo, base: commitar(repo, ESTRUTURA, "base") };
}

function perguntar(repo, args, env = {}) {
  const ambiente = { ...process.env, ...env };
  if (!("GITHUB_OUTPUT" in env)) delete ambiente.GITHUB_OUTPUT;
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: repo, encoding: "utf8", env: ambiente });
}

/** Para cada unidade, "sim" ou "não" depois de um commit com `arquivos`. */
function decisoes(t, arquivos) {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, arquivos, "mudança");
  const resultado = {};
  for (const unidade of UNIDADES) {
    const r = perguntar(repo, [unidade, base, commit]);
    assert.equal(r.status, 0, r.stderr);
    resultado[unidade] = r.stdout.split(":")[0];
  }
  return resultado;
}

const todas = { site: "sim", "site-api": "sim", precifica: "sim", reciboja: "sim", orcapro: "sim", printcost: "sim", lucromarket: "sim" };
const nenhuma = { site: "não", "site-api": "não", precifica: "não", reciboja: "não", orcapro: "não", printcost: "não", lucromarket: "não" };

test("sem commit no ar (primeira publicação) → publica", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(repo, ["precifica", "-", base]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^sim\b/);
  assert.match(r.stdout, /nenhuma versão no ar/);
});

test("commit no ar fora do histórico do commit a publicar → publica", (t) => {
  const { repo, base } = repositorio(t);
  // Um ramo que não chega à main: o commit no ar não é ancestral do novo.
  git(repo, "checkout", "-q", "-b", "outro");
  const fora = commitar(repo, { "apps/site/web/src/page.tsx": "outro\n" }, "fora");
  git(repo, "checkout", "-q", "main");
  const commit = commitar(repo, { "README.md": "# mudou\n" }, "main");
  assert.notEqual(fora, base);

  const r = perguntar(repo, ["site", fora, commit]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^sim\b/);
  assert.match(r.stdout, /fora do histórico/);
});

test("commit no ar desconhecido do repositório → publica", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(repo, ["site", "0".repeat(40), base]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^sim\b/);
});

test("mesmo commit no ar → não publica", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(repo, ["site", base, base]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^não\b/);
  assert.match(r.stdout, new RegExp(`sem mudança desde ${base}`));
});

test("mudança só em apps/precifica/web → só precifica", (t) => {
  assert.deepEqual(decisoes(t, { "apps/precifica/web/src/page.tsx": "v2\n" }), {
    site: "não",
    "site-api": "não",
    precifica: "sim",
    reciboja: "não",
    orcapro: "não",
    printcost: "não",
    lucromarket: "não",
  });
});

test("mudança só em apps/site/api → só site-api (o site não, apesar do devDependency de teste)", (t) => {
  assert.deepEqual(decisoes(t, { "apps/site/api/src/servidor.ts": "v2\n" }), {
    site: "não",
    "site-api": "sim",
    precifica: "não",
    reciboja: "não",
    orcapro: "não",
    printcost: "não",
    lucromarket: "não",
  });
});

test("mudança só em apps/site/web → só site", (t) => {
  assert.deepEqual(decisoes(t, { "apps/site/web/src/page.tsx": "v2\n" }), {
    site: "sim",
    "site-api": "não",
    precifica: "não",
    reciboja: "não",
    orcapro: "não",
    printcost: "não",
    lucromarket: "não",
  });
});

test("mudança só em apps/reciboja/web → só reciboja", (t) => {
  assert.deepEqual(decisoes(t, { "apps/reciboja/web/src/page.tsx": "v2\n" }), {
    site: "não",
    "site-api": "não",
    precifica: "não",
    reciboja: "sim",
    orcapro: "não",
    printcost: "não",
    lucromarket: "não",
  });
});

test("mudança só em apps/orcapro/web → só orcapro", (t) => {
  assert.deepEqual(decisoes(t, { "apps/orcapro/web/src/page.tsx": "v2\n" }), {
    site: "não",
    "site-api": "não",
    precifica: "não",
    reciboja: "não",
    orcapro: "sim",
    printcost: "não",
    lucromarket: "não",
  });
});

test("mudança só em apps/printcost/web → só printcost", (t) => {
  assert.deepEqual(decisoes(t, { "apps/printcost/web/src/page.tsx": "v2\n" }), {
    site: "não",
    "site-api": "não",
    precifica: "não",
    reciboja: "não",
    orcapro: "não",
    printcost: "sim",
    lucromarket: "não",
  });
});

test("mudança só em apps/lucromarket/web → só lucromarket", (t) => {
  assert.deepEqual(decisoes(t, { "apps/lucromarket/web/src/page.tsx": "v2\n" }), {
    site: "não",
    "site-api": "não",
    precifica: "não",
    reciboja: "não",
    orcapro: "não",
    printcost: "não",
    lucromarket: "sim",
  });
});

test("mudança em packages/shared/* → as unidades que declaram a dependência workspace:", (t) => {
  // typescript-config: declarado pelo site, pelo site-api, pelo reciboja, pelo orcapro, pelo printcost e pelo lucromarket.
  assert.deepEqual(decisoes(t, { "packages/shared/typescript-config/base.json": '{"a":1}\n' }), {
    site: "sim",
    "site-api": "sim",
    precifica: "não",
    reciboja: "sim",
    orcapro: "sim",
    printcost: "sim",
    lucromarket: "sim",
  });
});

test("dependência workspace: (csp-estatica, produção ou desenvolvimento) → só quem a declara", (t) => {
  assert.deepEqual(decisoes(t, { "packages/shared/csp-estatica/src/csp.mjs": "export const a = 1;\n" }), {
    site: "não",
    "site-api": "não",
    precifica: "sim",
    reciboja: "sim",
    orcapro: "sim",
    printcost: "sim",
    lucromarket: "sim",
  });
});

test("pacote compartilhado que ninguém declara → nenhuma", (t) => {
  assert.deepEqual(decisoes(t, { "packages/shared/sem-uso/index.js": "export const b = 2;\n" }), nenhuma);
});

for (const arquivo of [
  "infra/servidor/publicar.mjs",
  ".github/workflows/principal.yml",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".nvmrc",
  "turbo.json",
]) {
  test(`mudança em ${arquivo} → todas`, (t) => {
    const conteudo = arquivo === "package.json" ? pacote("nativcode-factory", { x: "1" }) : `# mudou ${arquivo}\n`;
    assert.deepEqual(decisoes(t, { [arquivo]: conteudo }), todas);
  });
}

test("package.json fora da raiz não conta como arquivo da raiz", (t) => {
  assert.deepEqual(decisoes(t, { "packages/shared/sem-uso/package.json": pacote("@nativcode/shared-sem-uso", { y: "1" }) }), nenhuma);
});

test("mudança só em specs/** ou docs/** → nenhuma", (t) => {
  assert.deepEqual(decisoes(t, { "specs/005/spec.md": "# v2\n", "docs/adr/0008.md": "# v2\n" }), nenhuma);
});

test("reciboja sem mudança desde o commit no ar → não publica", (t) => {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, { "apps/precifica/web/src/page.tsx": "v2\n", "specs/005/spec.md": "# v3\n" }, "outra");
  const r = perguntar(repo, ["reciboja", base, commit]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^não: reciboja: sem mudança/);
});

test("orcapro sem mudança desde o commit no ar → não publica", (t) => {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, { "apps/reciboja/web/src/page.tsx": "v2\n", "specs/007/spec.md": "# v3\n" }, "outra");
  const r = perguntar(repo, ["orcapro", base, commit]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^não: orcapro: sem mudança/);
});

test("printcost sem mudança desde o commit no ar → não publica", (t) => {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, { "apps/orcapro/web/src/page.tsx": "v2\n", "specs/008/spec.md": "# v3\n" }, "outra");
  const r = perguntar(repo, ["printcost", base, commit]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^não: printcost: sem mudança/);
});

test("lucromarket sem mudança desde o commit no ar → não publica", (t) => {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, { "apps/printcost/web/src/page.tsx": "v2\n", "specs/009/spec.md": "# v3\n" }, "outra");
  const r = perguntar(repo, ["lucromarket", base, commit]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^não: lucromarket: sem mudança/);
});

test("--forcar (dispatch acao=publicar) → publica mesmo sem mudança", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(repo, ["site", base, base, "--forcar"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^sim\b/);
  assert.match(r.stdout, /pedido manual/);
});

test("escreve publicar=true|false em $GITHUB_OUTPUT quando existe", (t) => {
  const { repo, base } = repositorio(t);
  const commit = commitar(repo, { "apps/precifica/web/src/page.tsx": "v2\n" }, "mudança");
  const saida = path.join(repo, "..", `${path.basename(repo)}-output`);
  t.after(() => fs.rmSync(saida, { force: true }));

  fs.writeFileSync(saida, "anterior=1\n");
  assert.equal(perguntar(repo, ["precifica", base, commit], { GITHUB_OUTPUT: saida }).status, 0);
  assert.equal(perguntar(repo, ["site", base, commit], { GITHUB_OUTPUT: saida }).status, 0);
  assert.equal(fs.readFileSync(saida, "utf8"), "anterior=1\npublicar=true\npublicar=false\n");
});

test("pedido inválido → código 2, sem decisão", (t) => {
  const { repo, base } = repositorio(t);
  for (const args of [
    [],
    ["site", base],
    ["outra", base, base],
    ["site", "abc", base],
    ["site", base, "HEAD"],
    ["site", base, base.toUpperCase()],
    ["site", base, base, "--outra"],
    ["site", base, base, "--forcar", "x"],
  ]) {
    const r = perguntar(repo, args);
    assert.equal(r.status, 2, `${args.join(" ")}: ${r.stdout}${r.stderr}`);
    assert.doesNotMatch(r.stdout, /^(sim|não)\b/);
  }
});

test("commit a publicar inexistente no repositório → erro (não decide)", (t) => {
  const { repo, base } = repositorio(t);
  const r = perguntar(repo, ["site", base, "f".repeat(40)]);
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stdout, /^(sim|não)\b/);
});
