#!/usr/bin/env node
// Empacota uma unidade publicável em tar.gz + .sha256 (spec 005, research §1 e §6).
//
//   node infra/ci/empacotar.mjs <unidade> <pasta> <destino.tar.gz>
//
// Recusa (e não gera nada) se a pasta tiver `.env` ou `.turbo` em qualquer nível, teste
// do projeto (`*.test.ts` fora de node_modules), link simbólico para fora da pasta ou
// faltar o conteúdo mínimo da unidade (o mesmo que o servidor confere ao receber).
//
// Exceção única: no site-api, o `pnpm deploy --legacy` cria
// node_modules/.pnpm/node_modules/@nativcode/<pacote>, um link para a pasta do monorepo
// (quebrado no servidor e com o caminho da máquina). O serviço não o usa; fica fora do
// pacote. Qualquer outro link para fora continua recusado.
//
// O tar é feito de uma cópia da pasta: no Linux, o pnpm liga arquivos de conteúdo igual ao
// mesmo arquivo do store (vínculos físicos), o tar gravaria o segundo como entrada de
// vínculo e o servidor recusa esse tipo de entrada (contracts/publicar.md, `receber`). A
// cópia cria arquivos independentes e mantém os links simbólicos como estão.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const FORA_DO_PACOTE = {
  "site-api": ["node_modules/.pnpm/node_modules/@nativcode"],
};

const CONTEUDO_MINIMO = {
  site: ["index.html"],
  precifica: ["index.html"],
  // spec 006, contracts/publicacao.md: páginas legais e a 404 do app.
  reciboja: ["index.html", "privacidade/index.html", "termos/index.html", "404.html"],
  // spec 007: o mesmo conteúdo mínimo do ReciboJá.
  orcapro: ["index.html", "privacidade/index.html", "termos/index.html", "404.html"],
  // spec 008, contracts/publicacao.md: sem páginas legais próprias; a 404 do app.
  printcost: ["index.html", "404.html"],
  // spec 009, contracts/publicacao.md: a 404 do app, as perguntas frequentes e as páginas legais.
  lucromarket: ["index.html", "404.html", "perguntas-frequentes/index.html", "privacidade/index.html", "termos/index.html"],
  "site-api": ["package.json", "src/servidor.ts", "node_modules"],
};

function falhar(mensagem) {
  console.error(`empacotar: ${mensagem}`);
  process.exit(1);
}

/** `.env`, `.env.local` etc. são segredos; `.env.example` é só o modelo. */
const ehAmbiente = (nome) => /^\.env(\..+)?$/.test(nome) && nome !== ".env.example";

function conferir(raiz, ignorar) {
  const real = fs.realpathSync.native(raiz);
  const recusas = [];
  const pendentes = [""];
  while (pendentes.length > 0) {
    const relativa = pendentes.pop();
    for (const entrada of fs.readdirSync(path.join(raiz, relativa), { withFileTypes: true })) {
      const nome = path.posix.join(relativa, entrada.name);
      if (ignorar.includes(nome)) continue;
      const dentroDeNodeModules = nome.split("/").includes("node_modules");
      if (ehAmbiente(entrada.name)) recusas.push(`${nome} (arquivo de ambiente)`);
      else if (entrada.name === ".turbo") recusas.push(`${nome} (cache do Turborepo)`);
      else if (!dentroDeNodeModules && entrada.name.endsWith(".test.ts")) recusas.push(`${nome} (teste)`);
      else if (entrada.isSymbolicLink()) {
        const alvo = fs.readlinkSync(path.join(raiz, nome));
        const resolvido = path.posix.normalize(path.posix.join(path.posix.dirname(nome), alvo));
        let fisico = null;
        try {
          // Resolução do sistema (a de Node é textual e aceitaria `l -> .` + `m -> l/..`).
          fisico = fs.realpathSync.native(path.join(raiz, nome));
        } catch {
          recusas.push(`${nome} (link quebrado)`);
          continue;
        }
        const foraFisico = fisico !== real && !fisico.startsWith(`${real}${path.sep}`);
        if (path.posix.isAbsolute(alvo) || resolvido === ".." || resolvido.startsWith("../") || foraFisico) {
          recusas.push(`${nome} (link para fora da pasta)`);
        }
      } else if (entrada.isDirectory()) pendentes.push(nome);
      else if (!entrada.isFile()) recusas.push(`${nome} (tipo de arquivo não suportado)`);
    }
  }
  return recusas;
}

const [unidade, pasta, destino, ...sobra] = process.argv.slice(2);
if (!unidade || !pasta || !destino || sobra.length > 0) {
  falhar("uso: empacotar.mjs <unidade> <pasta> <destino.tar.gz>");
}
if (!Object.hasOwn(CONTEUDO_MINIMO, unidade)) falhar(`unidade recusada: ${unidade}`);
if (!fs.statSync(pasta, { throwIfNoEntry: false })?.isDirectory()) falhar(`pasta inexistente: ${pasta}`);

const ignorar = FORA_DO_PACOTE[unidade] ?? [];
const recusas = conferir(pasta, ignorar);
for (const item of CONTEUDO_MINIMO[unidade]) {
  if (!fs.existsSync(path.join(pasta, item))) recusas.push(`${item} (conteúdo mínimo ausente)`);
}
if (recusas.length > 0) {
  falhar(`pacote recusado:\n${recusas.map((r) => `  - ${r}`).join("\n")}`);
}

fs.mkdirSync(path.dirname(path.resolve(destino)), { recursive: true });
const copia = fs.mkdtempSync(path.join(os.tmpdir(), `empacotar-${unidade}-`));
let tar;
try {
  const origem = path.resolve(pasta);
  fs.cpSync(origem, copia, {
    recursive: true,
    verbatimSymlinks: true,
    filter: (arquivo) => !ignorar.includes(path.relative(origem, arquivo).split(path.sep).join("/")),
  });
  tar = spawnSync("tar", ["-czf", path.resolve(destino), "-C", copia, "."], {
    // Sem metadados do macOS (arquivos ._*) quando empacotado localmente.
    env: { ...process.env, COPYFILE_DISABLE: "1" },
    stdio: ["ignore", "inherit", "inherit"],
  });
} finally {
  fs.rmSync(copia, { recursive: true, force: true });
}
if (tar.status !== 0) {
  fs.rmSync(destino, { force: true });
  falhar(`tar terminou com ${tar.status ?? tar.signal}`);
}

const hash = createHash("sha256").update(fs.readFileSync(destino)).digest("hex");
fs.writeFileSync(`${destino}.sha256`, `${hash}  ${path.basename(destino)}\n`);
console.log(`empacotar: ${unidade} ${path.basename(destino)} ${fs.statSync(destino).size} bytes sha256=${hash}`);
