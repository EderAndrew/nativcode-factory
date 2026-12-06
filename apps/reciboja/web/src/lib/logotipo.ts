import {
  dimensoesFinais,
  identificarImagem,
  LIMITES_LOGOTIPO,
} from "../domain/imagem";
import type { ErroLogotipo, Logotipo } from "../domain/tipos";

// Processamento do logotipo no dispositivo (research §4; FR-035, FR-036, FR-087,
// NFR-020). Ordem: tamanho do arquivo antes de ler; formato e dimensões pelo cabeçalho
// antes de decodificar; decodificação com `createImageBitmap`; redesenho num canvas com
// lado maior ≤ 1000 px, que descarta metadados (EXIF, localização) e normaliza tudo
// para PNG com transparência, guardado como `data:` URL (CSP: `img-src 'self' data:`).

const TIPO = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
} as const;

export async function processarLogotipo(
  arquivo: File,
): Promise<Logotipo | { readonly erro: ErroLogotipo }> {
  if (arquivo.size > LIMITES_LOGOTIPO.bytes) return { erro: "tamanho" };

  // Até 2 MB: o arquivo inteiro cabe na memória, e o SOF de um JPEG pode vir depois de
  // segmentos grandes (EXIF, perfil de cor).
  let conteudo: ArrayBuffer;
  try {
    conteudo = await arquivo.arrayBuffer();
  } catch {
    return { erro: "corrompido" };
  }
  const imagem = identificarImagem(new Uint8Array(conteudo));
  if ("erro" in imagem) return imagem;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(
      new Blob([conteudo], { type: TIPO[imagem.formato] }),
    );
  } catch {
    return { erro: "corrompido" };
  }

  try {
    const { largura, altura } = dimensoesFinais(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext("2d");
    if (!contexto) return { erro: "corrompido" };
    contexto.imageSmoothingEnabled = true;
    contexto.imageSmoothingQuality = "high";
    contexto.drawImage(bitmap, 0, 0, largura, altura);
    const dataUrl = canvas.toDataURL("image/png");
    // Libera a memória do canvas já (o elemento some com a referência).
    canvas.width = canvas.height = 0;
    return { dataUrl, largura, altura, nome: arquivo.name };
  } finally {
    bitmap.close();
  }
}
