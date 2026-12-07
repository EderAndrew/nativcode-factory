import type { Logotipo } from "./tipos";

// Identificação do logotipo (research §13; E24, E25, E29). Função pura: o formato vem
// da assinatura e as dimensões do cabeçalho, antes de qualquer decodificação. Extensão
// e `type` do navegador não decidem; SVG nunca passa. Mesmo procedimento do ReciboJá,
// reescrito no OrçaPro (NFR-024), com o PNG final de até 800 px.

export const LIMITES_LOGOTIPO = {
  /** Tamanho máximo do arquivo, conferido antes de ler. */
  bytes: 2 * 1024 * 1024,
  /** Lado máximo da imagem de origem. */
  lado: 6000,
  /** Área máxima da imagem de origem. */
  pixels: 24_000_000,
  /** Lado maior do PNG reencodado (também o máximo aceito no arquivo aberto). */
  ladoFinal: 800,
} as const;

export type FormatoImagem = "png" | "jpeg" | "webp";
export type ErroImagem = "formato" | "corrompido" | "dimensoes";

export interface ImagemIdentificada {
  readonly formato: FormatoImagem;
  readonly largura: number;
  readonly altura: number;
}

const ASSINATURA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Os bytes em `inicio` são exatamente `esperado` (números ou texto ASCII)? */
function comeca(
  bytes: Uint8Array,
  inicio: number,
  esperado: readonly number[] | string,
): boolean {
  const alvo =
    typeof esperado === "string"
      ? [...esperado].map((c) => c.charCodeAt(0))
      : esperado;
  return alvo.every((b, i) => bytes[inicio + i] === b);
}

/** `n` bytes a partir de `i`; `undefined` se o arquivo acabar antes. */
function ler(b: Uint8Array, i: number, n: number): number[] | undefined {
  return i + n <= b.length ? [...b.subarray(i, i + n)] : undefined;
}

const be16 = (b: Uint8Array, i: number) => {
  const v = ler(b, i, 2);
  return v && (v[0]! << 8) | v[1]!;
};
const be32 = (b: Uint8Array, i: number) => {
  const v = ler(b, i, 4);
  return v && ((v[0]! << 24) | (v[1]! << 16) | (v[2]! << 8) | v[3]!) >>> 0;
};
const le16 = (b: Uint8Array, i: number) => {
  const v = ler(b, i, 2);
  return v && v[0]! | (v[1]! << 8);
};
const le24 = (b: Uint8Array, i: number) => {
  const v = ler(b, i, 3);
  return v && v[0]! | (v[1]! << 8) | (v[2]! << 16);
};
const le32 = (b: Uint8Array, i: number) => {
  const v = ler(b, i, 4);
  return v && (v[0]! | (v[1]! << 8) | (v[2]! << 16) | (v[3]! << 24)) >>> 0;
};

type Dimensoes = { largura: number; altura: number } | undefined;

const dimensoes = (
  largura: number | undefined,
  altura: number | undefined,
): Dimensoes =>
  largura === undefined || altura === undefined
    ? undefined
    : { largura, altura };

/** PNG: o primeiro chunk é o `IHDR`, com largura e altura em 32 bits big-endian. */
function dimensoesPng(b: Uint8Array): Dimensoes {
  if (!comeca(b, 12, "IHDR")) return undefined;
  return dimensoes(be32(b, 16), be32(b, 20));
}

/** Marcadores SOFn: C0–CF, exceto DHT (C4), JPG (C8) e DAC (CC). */
const ehSof = (m: number) =>
  m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

/** JPEG: percorre os segmentos até o primeiro SOFn (altura e largura em 16 bits). */
function dimensoesJpeg(b: Uint8Array): Dimensoes {
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return undefined;
    while (b[i] === 0xff) i++; // 0xFF extras são preenchimento
    const marcador = b[i];
    if (marcador === undefined) return undefined;
    i++;
    if (marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd8)) continue;
    if (marcador === 0xd9 || marcador === 0xda) return undefined;
    const tamanho = be16(b, i);
    if (tamanho === undefined || tamanho < 2) return undefined;
    if (ehSof(marcador)) return dimensoes(be16(b, i + 5), be16(b, i + 3));
    i += tamanho;
  }
  return undefined;
}

/** WebP: o primeiro chunk diz a variante (`VP8 `, `VP8L` ou `VP8X`). */
function dimensoesWebp(b: Uint8Array): Dimensoes {
  const d = 20; // início dos dados do primeiro chunk
  if (comeca(b, 12, "VP8 ")) {
    if (!comeca(b, d + 3, [0x9d, 0x01, 0x2a])) return undefined;
    const largura = le16(b, d + 6);
    const altura = le16(b, d + 8);
    return dimensoes(
      largura === undefined ? undefined : largura & 0x3fff,
      altura === undefined ? undefined : altura & 0x3fff,
    );
  }
  if (comeca(b, 12, "VP8L")) {
    if (b[d] !== 0x2f) return undefined;
    const bits = le32(b, d + 1);
    return bits === undefined
      ? undefined
      : { largura: (bits & 0x3fff) + 1, altura: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (comeca(b, 12, "VP8X")) {
    const largura = le24(b, d + 4);
    const altura = le24(b, d + 7);
    return dimensoes(
      largura === undefined ? undefined : largura + 1,
      altura === undefined ? undefined : altura + 1,
    );
  }
  return undefined;
}

/**
 * Formato pela assinatura e dimensões pelo cabeçalho. Recusa: assinatura desconhecida
 * (inclusive SVG) → `formato`; cabeçalho cortado, ilegível ou com dimensão zero →
 * `corrompido`; acima de 6000 px num lado ou de 24 megapixels → `dimensoes`.
 */
export function identificarImagem(
  bytes: Uint8Array,
): ImagemIdentificada | { readonly erro: ErroImagem } {
  let formato: FormatoImagem;
  let medidas: Dimensoes;
  if (comeca(bytes, 0, ASSINATURA_PNG)) {
    formato = "png";
    medidas = dimensoesPng(bytes);
  } else if (comeca(bytes, 0, [0xff, 0xd8, 0xff])) {
    formato = "jpeg";
    medidas = dimensoesJpeg(bytes);
  } else if (comeca(bytes, 0, "RIFF") && comeca(bytes, 8, "WEBP")) {
    formato = "webp";
    medidas = dimensoesWebp(bytes);
  } else {
    return { erro: "formato" };
  }

  if (!medidas || medidas.largura === 0 || medidas.altura === 0) {
    return { erro: "corrompido" };
  }
  const { largura, altura } = medidas;
  if (
    largura > LIMITES_LOGOTIPO.lado ||
    altura > LIMITES_LOGOTIPO.lado ||
    largura * altura > LIMITES_LOGOTIPO.pixels
  ) {
    return { erro: "dimensoes" };
  }
  return { formato, largura, altura };
}

/** Tamanho do PNG reencodado: lado maior até 800 px, mesma proporção, nunca zero. */
export function dimensoesFinais(
  largura: number,
  altura: number,
): { largura: number; altura: number } {
  const escala = Math.min(
    1,
    LIMITES_LOGOTIPO.ladoFinal / Math.max(largura, altura),
  );
  return {
    largura: Math.max(1, Math.round(largura * escala)),
    altura: Math.max(1, Math.round(altura * escala)),
  };
}

const PREFIXO_PNG = "data:image/png;base64,";
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * Logotipo de um arquivo aberto: `data:` URL de PNG com até 800 px no lado maior.
 * Confere só o cabeçalho; a decodificação e o redesenho ficam em `src/lib/` (E29).
 */
export function lerLogotipoDataUrl(dataUrl: string): Logotipo | null {
  if (!dataUrl.startsWith(PREFIXO_PNG)) return null;
  const base64 = dataUrl.slice(PREFIXO_PNG.length);
  if (base64.length % 4 !== 0 || !BASE64.test(base64)) return null;
  let binario: string;
  try {
    binario = atob(base64);
  } catch {
    return null;
  }
  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
  const imagem = identificarImagem(bytes);
  if ("erro" in imagem || imagem.formato !== "png") return null;
  if (Math.max(imagem.largura, imagem.altura) > LIMITES_LOGOTIPO.ladoFinal)
    return null;
  return { dataUrl, largura: imagem.largura, altura: imagem.altura };
}
