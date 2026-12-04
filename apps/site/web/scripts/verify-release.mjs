#!/usr/bin/env node
/**
 * Verificação antes de publicar o site (spec 003, research.md §11; alterada pela spec 004,
 * FR-020, e pela spec 005, T016). Não publica nada nem acessa a rede. Falha enquanto quem publica não confirmar,
 * com `--envio-confirmado`, que o envio do formulário de contato está configurado e
 * testado no servidor; lista o que ainda precisa ser conferido à mão. Nunca imprime
 * endereços de e-mail.
 *
 * Uso: pnpm --filter @nativcode/site-web verify:release [-- --envio-confirmado]
 * Lê `src/content/` direto (Node 24 remove os tipos de arquivos `.ts`).
 */
import console from "node:console";
import process from "node:process";

import { produtos } from "../src/content/produtos.ts";

const erros = [];
const envioConfirmado = process.argv.includes("--envio-confirmado");

if (!envioConfirmado) {
  erros.push(
    "Envio do formulário de contato não confirmado. No servidor, rode " +
      "`scripts/verificar.ts` e `scripts/enviar-teste.ts` do serviço publicado " +
      '(infra/README.md, "Verificar o envio"), confira que a mensagem de teste ' +
      "chegou e rode esta verificação de novo com --envio-confirmado " +
      "(spec 004, FR-020).",
  );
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
Formulário de contato (spec 004, FR-020), no servidor, em /srv/nativcode/site-api/current
(infra/README.md, "Verificar o envio"):
  1. node --env-file=/etc/nativcode/site-api.env scripts/verificar.ts      → ok
  2. node --env-file=/etc/nativcode/site-api.env scripts/enviar-teste.ts   → enviado
  3. A mensagem "[Site NativCode] Mensagem de teste" chegou à caixa de entrada.

Verificações manuais restantes:
  - Textos do formulário e a Política de privacidade aprovados (spec 004, FR-018).
  - Domínio, HTTPS, Nginx, pm2, cabeçalhos (CSP com os hashes dos scripts inline,
    form-action 'self' e connect-src 'self') e smoke test: spec 005 (infra/README.md).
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
