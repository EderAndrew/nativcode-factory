import {
  dimensoesFinais,
  identificarImagem,
  LIMITES_LOGOTIPO,
  lerLogotipoDataUrl,
  type ErroImagem,
} from "../domain/imagem";
import type { Logotipo } from "../domain/tipos";

// Logotipo enviado pela pessoa (T060; research §13; FR-028; E24, E25; data-model.md
// Logotipo.dataUrl, Logotipo.largura, Logotipo.altura). Carregado só quando a pessoa
// escolhe uma imagem (chunk à parte, fora do JS inicial; research §22). A ordem é a do
// ReciboJá: tamanho antes de ler; formato pela assinatura e dimensões pelo cabeçalho
// antes de decodificar; `createImageBitmap`; redesenho num canvas com o lado maior até
// 800 px, exportado em PNG. Nada sai do dispositivo; bitmap e canvas são liberados.

export type ResultadoLogotipo =
  | { readonly ok: true; readonly logotipo: Logotipo }
  | { readonly ok: false; readonly mensagem: string };

/** Recusas (contracts/ui.md, "Logotipo"). */
const MENSAGENS: Record<ErroImagem | "grande", string> = {
  formato: "Formato não aceito. Envie PNG, JPEG ou WebP.",
  grande: "Arquivo acima de 2 MB.",
  dimensoes: "Imagem grande demais (máximo de 6000 px por lado).",
  corrompido: "Não foi possível ler a imagem.",
};

const recusa = (erro: keyof typeof MENSAGENS): ResultadoLogotipo => ({
  ok: false,
  mensagem: MENSAGENS[erro],
});

/**
 * Redesenha a imagem decodificada num canvas, com o lado maior até 800 px e a mesma
 * proporção (E24), e exporta um PNG novo (a transparência fica). Fecha o bitmap e zera
 * o canvas ao terminar. `null` se o navegador não conseguir desenhar.
 */
export function redesenhar(bitmap: ImageBitmap): Logotipo | null {
  const canvas = document.createElement("canvas");
  try {
    const { largura, altura } = dimensoesFinais(bitmap.width, bitmap.height);
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext("2d");
    if (!contexto) return null;
    contexto.drawImage(bitmap, 0, 0, largura, altura);
    // Confere o PNG gerado como o de um arquivo aberto (assinatura, até 800 px).
    return lerLogotipoDataUrl(canvas.toDataURL("image/png"));
  } catch {
    return null;
  } finally {
    bitmap.close();
    // Libera a memória do canvas (o PNG já está na `data:` URL).
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Lê, confere e reencoda a imagem escolhida. A anterior não é tocada aqui. */
export async function carregarLogotipo(
  arquivo: File,
): Promise<ResultadoLogotipo> {
  if (arquivo.size > LIMITES_LOGOTIPO.bytes) return recusa("grande");
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = new Uint8Array(await arquivo.arrayBuffer());
  } catch {
    return recusa("corrompido");
  }
  const imagem = identificarImagem(bytes);
  if ("erro" in imagem) return recusa(imagem.erro);

  let bitmap: ImageBitmap;
  try {
    // O tipo vem da assinatura, não do arquivo escolhido.
    bitmap = await createImageBitmap(
      new Blob([bytes], { type: `image/${imagem.formato}` }),
    );
  } catch {
    return recusa("corrompido");
  }
  const logotipo = redesenhar(bitmap);
  return logotipo ? { ok: true, logotipo } : recusa("corrompido");
}
