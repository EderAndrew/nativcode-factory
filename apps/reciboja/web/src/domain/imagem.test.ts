import { describe, expect, it } from "vitest";

import { dimensoesFinais, identificarImagem, LIMITES_LOGOTIPO } from "./imagem";

// research §4: formato pela assinatura, dimensões pelo cabeçalho, limites antes de
// decodificar. Bytes montados à mão: só o cabeçalho importa aqui.

const be32 = (n: number) => [
  (n >>> 24) & 0xff,
  (n >>> 16) & 0xff,
  (n >>> 8) & 0xff,
  n & 0xff,
];
const le16 = (n: number) => [n & 0xff, (n >>> 8) & 0xff];
const le24 = (n: number) => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const bytes = (...partes: number[][]) => new Uint8Array(partes.flat());

const ASSINATURA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function png(largura: number, altura: number): Uint8Array {
  return bytes(
    ASSINATURA_PNG,
    be32(13),
    ascii("IHDR"),
    be32(largura),
    be32(altura),
    [8, 6, 0, 0, 0],
    be32(0), // CRC (não conferido aqui)
  );
}

/** Segmento JPEG com marcador e conteúdo (o tamanho inclui os 2 bytes dele). */
const segmento = (marcador: number, conteudo: number[]) => [
  0xff,
  marcador,
  ((conteudo.length + 2) >>> 8) & 0xff,
  (conteudo.length + 2) & 0xff,
  ...conteudo,
];

function jpeg(
  largura: number,
  altura: number,
  sof = 0xc0,
  antes: number[][] = [],
): Uint8Array {
  return bytes(
    [0xff, 0xd8],
    segmento(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...antes,
    segmento(sof, [
      8,
      (altura >>> 8) & 0xff,
      altura & 0xff,
      (largura >>> 8) & 0xff,
      largura & 0xff,
      3,
      1,
      0x22,
      0,
      2,
      0x11,
      1,
      3,
      0x11,
      1,
    ]),
    segmento(0xda, [3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0]),
    [0xff, 0xd9],
  );
}

function webp(fourcc: string, dados: number[]): Uint8Array {
  return bytes(
    ascii("RIFF"),
    le24(dados.length + 12),
    [0],
    ascii("WEBP"),
    ascii(fourcc),
    le24(dados.length),
    [0],
    dados,
  );
}

/** VP8 (com perdas): frame tag, código de início, largura e altura de 14 bits. */
const webpVp8 = (largura: number, altura: number) =>
  webp("VP8 ", [
    0x30,
    0x5e,
    0x00,
    0x9d,
    0x01,
    0x2a,
    ...le16(largura),
    ...le16(altura),
    0,
    0,
  ]);

/** VP8L (sem perdas): 0x2F e largura-1, altura-1 em 14 bits cada. */
function webpVp8l(largura: number, altura: number): Uint8Array {
  const bits = ((largura - 1) & 0x3fff) | (((altura - 1) & 0x3fff) << 14);
  return webp("VP8L", [
    0x2f,
    bits & 0xff,
    (bits >>> 8) & 0xff,
    (bits >>> 16) & 0xff,
    (bits >>> 24) & 0xff,
    0,
  ]);
}

/** VP8X (estendido): flags, 3 reservados, largura-1 e altura-1 em 24 bits. */
const webpVp8x = (largura: number, altura: number) =>
  webp("VP8X", [0x10, 0, 0, 0, ...le24(largura - 1), ...le24(altura - 1)]);

describe("identificarImagem — formatos aceitos", () => {
  it("PNG: dimensões do IHDR", () => {
    expect(identificarImagem(png(300, 120))).toEqual({
      formato: "png",
      largura: 300,
      altura: 120,
    });
  });

  it("JPEG: dimensões do SOF0, depois de outros segmentos", () => {
    const exif = segmento(0xe1, [
      ...ascii("Exif"),
      0,
      0,
      ...Array(200).fill(7),
    ]);
    expect(identificarImagem(jpeg(400, 300, 0xc0, [exif]))).toEqual({
      formato: "jpeg",
      largura: 400,
      altura: 300,
    });
  });

  it("JPEG progressivo (SOF2) e bytes de preenchimento entre marcadores", () => {
    const comPreenchimento = jpeg(640, 480, 0xc2);
    // Insere 0xFF extras antes do marcador SOF2 (permitido pela norma).
    const i = comPreenchimento.findIndex(
      (b, k) => b === 0xff && comPreenchimento[k + 1] === 0xc2,
    );
    const resultado = identificarImagem(
      new Uint8Array([
        ...comPreenchimento.slice(0, i),
        0xff,
        0xff,
        ...comPreenchimento.slice(i),
      ]),
    );
    expect(resultado).toEqual({ formato: "jpeg", largura: 640, altura: 480 });
  });

  it("JPEG: DHT (C4) não é confundido com SOF", () => {
    const dht = segmento(0xc4, Array(20).fill(0));
    expect(identificarImagem(jpeg(50, 60, 0xc1, [dht]))).toEqual({
      formato: "jpeg",
      largura: 50,
      altura: 60,
    });
  });

  it("WebP VP8, VP8L e VP8X", () => {
    expect(identificarImagem(webpVp8(400, 300))).toEqual({
      formato: "webp",
      largura: 400,
      altura: 300,
    });
    expect(identificarImagem(webpVp8l(256, 128))).toEqual({
      formato: "webp",
      largura: 256,
      altura: 128,
    });
    expect(identificarImagem(webpVp8x(1000, 200))).toEqual({
      formato: "webp",
      largura: 1000,
      altura: 200,
    });
  });
});

describe("identificarImagem — recusas", () => {
  it("SVG (texto XML) é formato não aceito", () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    );
    expect(identificarImagem(svg)).toEqual({ erro: "formato" });
    const comBom = new Uint8Array([0xef, 0xbb, 0xbf, ...svg]);
    expect(identificarImagem(comBom)).toEqual({ erro: "formato" });
  });

  it("assinatura desconhecida, texto renomeado, GIF e arquivo vazio: formato", () => {
    const texto = new TextEncoder().encode("Isto é um arquivo de texto.");
    expect(identificarImagem(texto)).toEqual({ erro: "formato" });
    expect(identificarImagem(bytes(ascii("GIF89a"), [1, 0, 1, 0]))).toEqual({
      erro: "formato",
    });
    expect(identificarImagem(new Uint8Array())).toEqual({ erro: "formato" });
    // RIFF que não é WebP (WAV).
    expect(
      identificarImagem(bytes(ascii("RIFF"), [0, 0, 0, 0], ascii("WAVEfmt "))),
    ).toEqual({ erro: "formato" });
  });

  it("assinatura certa com cabeçalho cortado ou ilegível: corrompido", () => {
    expect(identificarImagem(png(10, 10).slice(0, 20))).toEqual({
      erro: "corrompido",
    });
    expect(identificarImagem(bytes(ASSINATURA_PNG))).toEqual({
      erro: "corrompido",
    });
    // PNG cujo primeiro chunk não é IHDR.
    const semIhdr = png(10, 10);
    semIhdr.set(ascii("IDAT"), 12);
    expect(identificarImagem(semIhdr)).toEqual({ erro: "corrompido" });
    // JPEG sem SOF antes do fim / do SOS.
    expect(identificarImagem(bytes([0xff, 0xd8, 0xff, 0xd9]))).toEqual({
      erro: "corrompido",
    });
    expect(identificarImagem(jpeg(10, 10).slice(0, 25))).toEqual({
      erro: "corrompido",
    });
    // WebP com chunk desconhecido ou cortado.
    expect(
      identificarImagem(webp("ABCD", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0])),
    ).toEqual({ erro: "corrompido" });
    expect(identificarImagem(webpVp8(10, 10).slice(0, 26))).toEqual({
      erro: "corrompido",
    });
  });

  it("dimensão zero: corrompido", () => {
    expect(identificarImagem(png(0, 10))).toEqual({ erro: "corrompido" });
    expect(identificarImagem(jpeg(10, 0))).toEqual({ erro: "corrompido" });
  });

  it("acima de 6000 px num lado ou de 24 megapixels: dimensoes", () => {
    expect(LIMITES_LOGOTIPO).toMatchObject({
      bytes: 2 * 1024 * 1024,
      lado: 6000,
      pixels: 24_000_000,
      ladoFinal: 1000,
    });
    expect(identificarImagem(png(6000, 4000))).toMatchObject({ largura: 6000 });
    expect(identificarImagem(png(6001, 10))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(png(7000, 100))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(jpeg(10, 6001))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(png(5000, 5000))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(webpVp8l(1, 16384))).toEqual({
      erro: "dimensoes",
    });
    expect(identificarImagem(webpVp8x(16_000_000, 2))).toEqual({
      erro: "dimensoes",
    });
  });
});

describe("dimensoesFinais", () => {
  it("lado maior até 1000 px, proporção preservada", () => {
    expect(dimensoesFinais(300, 120)).toEqual({ largura: 300, altura: 120 });
    expect(dimensoesFinais(1200, 40)).toEqual({ largura: 1000, altura: 33 });
    expect(dimensoesFinais(40, 800)).toEqual({ largura: 40, altura: 800 });
    expect(dimensoesFinais(6000, 4000)).toEqual({ largura: 1000, altura: 667 });
    expect(dimensoesFinais(4000, 6000)).toEqual({ largura: 667, altura: 1000 });
  });

  it("nunca chega a zero", () => {
    expect(dimensoesFinais(6000, 1)).toEqual({ largura: 1000, altura: 1 });
  });
});
