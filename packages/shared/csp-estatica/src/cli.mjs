#!/usr/bin/env node
// csp-estatica <out> --form-action self|none
//
// Códigos: 0 ok; 1 página com erro (nada gravado); 2 argumentos inválidos.
import fs from "node:fs";
import { processarPasta } from "./csp.mjs";

const USO = "uso: csp-estatica <pasta-out> --form-action self|none";

const args = process.argv.slice(2);
const [pasta, opcao, formAction] = args;
if (
  args.length !== 3 ||
  opcao !== "--form-action" ||
  (formAction !== "self" && formAction !== "none") ||
  !fs.statSync(pasta ?? "", { throwIfNoEntry: false })?.isDirectory()
) {
  console.error(`csp-estatica: argumentos inválidos: ${args.join(" ")}`);
  console.error(USO);
  process.exit(2);
}

try {
  const { paginas, hashes } = processarPasta(String(pasta), { formAction });
  console.log(`csp-estatica: ${paginas} páginas, ${hashes} hashes`);
} catch (erro) {
  console.error(`csp-estatica: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exit(1);
}
