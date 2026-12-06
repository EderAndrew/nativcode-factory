import type { ErroLogotipo, ImagemIdentificada } from "./tipos";

// Identificação do logotipo (research §4; FR-029, FR-035, NFR-020). Função pura: o
// formato vem da assinatura e as dimensões do cabeçalho, antes de qualquer
// decodificação. Extensão e `type` do navegador não decidem; SVG nunca passa.

export const LIMITES_LOGOTIPO = {
  /** Tamanho máximo do arquivo, conferido antes de ler. */
  bytes: 2 * 1024 * 1024,
  /** Lado máximo da imagem de origem. */
  lado: 6000,
  /** Área máxima da imagem de origem. */
  pixels: 24_000_000,
  /** Lado maior do PNG reencodado. */
  ladoFinal: 1000,
} as const;

type Resultado = ImagemIdentificada | { readonly erro: ErroLogotipo };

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

/** Lê `n` bytes a partir de `i`; `undefined` se o arquivo acabar antes. */
function ler(bytes: Uint8Array, i: number, n: number): number[] | undefined {
  return i + n <= bytes.length ? [...bytes.subarray(i, i + n)] : undefined;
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

/** PNG: o primeiro chunk é o `IHDR`, com largura e altura em 32 bits big-endian. */
function dimensoesPng(b: Uint8Array): Dimensoes {
  if (!comeca(b, 12, "IHDR")) return undefined;
  const largura = be32(b, 16);
  const altura = be32(b, 20);
  return largura === undefined || altura === undefined
    ? undefined
    : { largura, altura };
}

/** Marcadores SOFn: C0–CF, exceto DHT (C4), JPG (C8) e DAC (CC). */
const ehSof = (m: number) =>
  m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

/** JPEG: percorre os segmentos até o primeiro SOFn (altura e largura em 16 bits). */
function dimensoesJpeg(b: Uint8Array): Dimensoes {
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return undefined;
    // Bytes 0xFF extras antes do marcador são preenchimento.
    while (b[i] === 0xff) i++;
    const marcador = b[i];
    if (marcador === undefined) return undefined;
    i++;
    // Marcadores sem conteúdo: TEM, RSTn, SOI.
    if (marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd8)) continue;
    // Fim da imagem ou início dos dados sem ter achado o SOF.
    if (marcador === 0xd9 || marcador === 0xda) return undefined;
    const tamanho = be16(b, i);
    if (tamanho === undefined || tamanho < 2) return undefined;
    if (ehSof(marcador)) {
      const altura = be16(b, i + 3);
      const largura = be16(b, i + 5);
      return largura === undefined || altura === undefined
        ? undefined
        : { largura, altura };
    }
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
    return largura === undefined || altura === undefined
      ? undefined
      : { largura: largura & 0x3fff, altura: altura & 0x3fff };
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
    return largura === undefined || altura === undefined
      ? undefined
      : { largura: largura + 1, altura: altura + 1 };
  }
  return undefined;
}

/**
 * Formato pela assinatura e dimensões pelo cabeçalho. Recusa: assinatura desconhecida
 * (inclusive SVG) → `formato`; cabeçalho cortado, ilegível ou com dimensão zero →
 * `corrompido`; acima de 6000 px num lado ou de 24 megapixels → `dimensoes`.
 */
export function identificarImagem(bytes: Uint8Array): Resultado {
  let formato: ImagemIdentificada["formato"];
  let dimensoes: Dimensoes;
  if (comeca(bytes, 0, ASSINATURA_PNG)) {
    formato = "png";
    dimensoes = dimensoesPng(bytes);
  } else if (comeca(bytes, 0, [0xff, 0xd8, 0xff])) {
    formato = "jpeg";
    dimensoes = dimensoesJpeg(bytes);
  } else if (comeca(bytes, 0, "RIFF") && comeca(bytes, 8, "WEBP")) {
    formato = "webp";
    dimensoes = dimensoesWebp(bytes);
  } else {
    return { erro: "formato" };
  }

  if (!dimensoes || dimensoes.largura === 0 || dimensoes.altura === 0) {
    return { erro: "corrompido" };
  }
  const { largura, altura } = dimensoes;
  if (
    largura > LIMITES_LOGOTIPO.lado ||
    altura > LIMITES_LOGOTIPO.lado ||
    largura * altura > LIMITES_LOGOTIPO.pixels
  ) {
    return { erro: "dimensoes" };
  }
  return { formato, largura, altura };
}

/** Tamanho do PNG reencodado: lado maior até 1000 px, mesma proporção, nunca zero. */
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
