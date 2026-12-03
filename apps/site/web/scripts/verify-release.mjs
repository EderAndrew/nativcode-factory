#!/usr/bin/env node
/**
 * Verificação antes de publicar o site (research.md §11; quickstart.md §7). Não publica
 * nada nem acessa a rede: falha enquanto o e-mail de contato não for informado (US6,
 * cenário 3) e lista o que ainda precisa ser conferido à mão.
 *
 * Uso: pnpm --filter @nativcode/site-web verify:release
 * Lê `src/content/` direto (Node 24 remove os tipos de arquivos `.ts`).
 */
import console from "node:console";
import process from "node:process";

import { produtos } from "../src/content/produtos.ts";
import { site } from "../src/content/site.ts";

const erros = [];
const email = site.contato.email?.trim() ?? "";

if (email === "") {
  erros.push(
    "contato.email não informado em src/content/site.ts. A publicação fica bloqueada " +
      "até o responsável informar o e-mail institucional (FR-016; US6, cenário 3). " +
      "Nenhum endereço deve ser inventado.",
  );
} else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  erros.push(`contato.email não parece um endereço de e-mail: "${email}".`);
}

const disponiveis = produtos.filter((p) => p.situacao === "disponivel");
for (const produto of disponiveis) {
  if (!produto.url.startsWith("https://")) {
    erros.push(`${produto.nome}: a URL não usa HTTPS (${produto.url}).`);
  }
}

console.log("verify:release — conferências antes da publicação\n");
console.log("Produtos disponíveis: conferir que cada URL responde por HTTPS:");
if (disponiveis.length === 0) console.log("  (nenhum produto disponível)");
for (const produto of disponiveis)
  console.log(`  - ${produto.nome}: ${produto.url}`);

console.log(`
Verificações manuais restantes (quickstart.md §6 e §7):
  - E-mail de contato existe e é monitorado.
  - Textos marcados como (proposta) e a Política de privacidade aprovados (SC-012, FR-018).
  - Domínio, HTTPS, cabeçalhos (CSP com os hashes dos scripts inline) e smoke test:
    spec de publicação.
`);

if (erros.length > 0) {
  console.error("Publicação bloqueada:");
  for (const erro of erros) console.error(`  ✗ ${erro}`);
  process.exitCode = 1;
} else {
  console.log(
    "Nenhum bloqueio automático. Faça as verificações manuais acima.",
  );
}
