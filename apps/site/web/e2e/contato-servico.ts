import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Page } from "@playwright/test";

/** Destino de teste do serviço de envio (domínio reservado `.test`: nunca é publicado). */
export const DESTINO_DE_TESTE = "destino@exemplo.test";

/** Onde o serviço dos E2E grava as mensagens "enviadas" (uma linha JSON por mensagem). */
export const ARQUIVO_DE_MENSAGENS = join(
  tmpdir(),
  "nativcode-site-e2e-mensagens.jsonl",
);

export type MensagemGravada = {
  subject: string;
  text: string;
  replyTo: { address: string } | string;
  to: unknown;
};

/** Mensagens gravadas cujo assunto contém `marca` (cada teste usa uma marca única). */
export async function mensagensCom(marca: string): Promise<MensagemGravada[]> {
  let conteudo = "";
  try {
    conteudo = await readFile(ARQUIVO_DE_MENSAGENS, "utf8");
  } catch {
    return [];
  }
  return conteudo
    .split("\n")
    .filter(Boolean)
    .map((linha) => JSON.parse(linha) as MensagemGravada)
    .filter((m) => m.subject.includes(marca));
}

/** Marca única para o título de um envio (encontra a mensagem sem limpar o arquivo). */
export function marcaUnica(): string {
  return `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Cada teste envia de um "IP" próprio, para os limites por origem não se cruzarem. */
export async function origemUnica(page: Page): Promise<void> {
  const n = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "X-Real-IP": `198.51.${n()}.${n()}` });
}
