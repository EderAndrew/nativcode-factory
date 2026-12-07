import { describe, expect, it } from "vitest";

import {
  dimensoesFinais,
  identificarImagem,
  LIMITES_LOGOTIPO,
  lerLogotipoDataUrl,
} from "./imagem";

// research §13; E24, E25. Formato pela assinatura, dimensões pelo cabeçalho e limites
// antes de decodificar. Fixtures pequenas montadas à mão: só o cabeçalho importa aqui.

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
    be32(0),
  );
}

const segmento = (marcador: number, conteudo: number[]) => [
  0xff,
  marcador,
  ((conteudo.length + 2) >>> 8) & 0xff,
  (conteudo.length + 2) & 0xff,
  ...conteudo,
];

function jpeg(largura: number, altura: number, sof = 0xc0): Uint8Array {
  return bytes(
    [0xff, 0xd8],
    segmento(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    segmento(0xc4, Array(20).fill(0)), // DHT antes do SOF: não é SOF
    segmento(sof, [
      8,
      (altura >>> 8) & 0xff,
      altura & 0xff,
      (largura >>> 8) & 0xff,
      largura & 0xff,
      1,
      1,
      0x11,
      0,
    ]),
    segmento(0xda, [1, 1, 0, 0, 0x3f, 0]),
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

const webpVp8 = (largura: number, altura: number) =>
  webp("VP8 ", [
    0x30,
    0x5e,
    0,
    0x9d,
    0x01,
    0x2a,
    ...le16(largura),
    ...le16(altura),
    0,
    0,
  ]);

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

const webpVp8x = (largura: number, altura: number) =>
  webp("VP8X", [0x10, 0, 0, 0, ...le24(largura - 1), ...le24(altura - 1)]);

const paraBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

describe("identificarImagem — aceitas", () => {
  it("PNG pelo IHDR", () => {
    expect(identificarImagem(png(300, 120))).toEqual({
      formato: "png",
      largura: 300,
      altura: 120,
    });
  });

  it("JPEG pelo primeiro SOF (baseline e progressivo), ignorando DHT", () => {
    expect(identificarImagem(jpeg(400, 300))).toEqual({
      formato: "jpeg",
      largura: 400,
      altura: 300,
    });
    expect(identificarImagem(jpeg(640, 480, 0xc2))).toEqual({
      formato: "jpeg",
      largura: 640,
      altura: 480,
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

describe("identificarImagem — recusas (E25)", () => {
  it("SVG nunca passa, com ou sem BOM", () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    );
    expect(identificarImagem(svg)).toEqual({ erro: "formato" });
    expect(
      identificarImagem(new Uint8Array([0xef, 0xbb, 0xbf, ...svg])),
    ).toEqual({
      erro: "formato",
    });
  });

  it("texto renomeado para .png, GIF, RIFF que não é WebP e arquivo vazio", () => {
    expect(
      identificarImagem(new TextEncoder().encode("Isto é um texto renomeado.")),
    ).toEqual({ erro: "formato" });
    expect(identificarImagem(bytes(ascii("GIF89a"), [1, 0, 1, 0]))).toEqual({
      erro: "formato",
    });
    expect(
      identificarImagem(bytes(ascii("RIFF"), [0, 0, 0, 0], ascii("WAVEfmt "))),
    ).toEqual({ erro: "formato" });
    expect(identificarImagem(new Uint8Array())).toEqual({ erro: "formato" });
  });

  it("PNG truncado ou sem IHDR, JPEG sem SOF, WebP cortado: corrompido", () => {
    expect(identificarImagem(png(10, 10).slice(0, 20))).toEqual({
      erro: "corrompido",
    });
    const semIhdr = png(10, 10);
    semIhdr.set(ascii("IDAT"), 12);
    expect(identificarImagem(semIhdr)).toEqual({ erro: "corrompido" });
    expect(identificarImagem(bytes([0xff, 0xd8, 0xff, 0xd9]))).toEqual({
      erro: "corrompido",
    });
    expect(identificarImagem(webpVp8(10, 10).slice(0, 26))).toEqual({
      erro: "corrompido",
    });
    expect(identificarImagem(png(0, 10))).toEqual({ erro: "corrompido" });
  });

  it("cabeçalho de 7000 px e acima de 24 MP: dimensoes, antes de decodificar", () => {
    expect(LIMITES_LOGOTIPO).toEqual({
      bytes: 2 * 1024 * 1024,
      lado: 6000,
      pixels: 24_000_000,
      ladoFinal: 800,
    });
    expect(identificarImagem(png(6000, 4000))).toMatchObject({ largura: 6000 });
    expect(identificarImagem(png(7000, 100))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(jpeg(100, 7000))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(png(5000, 5000))).toEqual({ erro: "dimensoes" });
    expect(identificarImagem(webpVp8x(16_000_000, 2))).toEqual({
      erro: "dimensoes",
    });
  });
});

describe("dimensoesFinais", () => {
  it("lado maior até 800 px, sem distorcer (E24) e nunca zero", () => {
    expect(dimensoesFinais(300, 120)).toEqual({ largura: 300, altura: 120 });
    expect(dimensoesFinais(1600, 400)).toEqual({ largura: 800, altura: 200 });
    expect(dimensoesFinais(400, 6000)).toEqual({ largura: 53, altura: 800 });
    expect(dimensoesFinais(6000, 1)).toEqual({ largura: 800, altura: 1 });
  });
});

describe("lerLogotipoDataUrl (arquivo aberto, E29)", () => {
  it("aceita data: URL de PNG com até 800 px no lado maior", () => {
    const url = `data:image/png;base64,${paraBase64(png(800, 200))}`;
    expect(lerLogotipoDataUrl(url)).toEqual({
      dataUrl: url,
      largura: 800,
      altura: 200,
    });
  });

  it.each([
    [
      "PNG maior que 800 px",
      `data:image/png;base64,${paraBase64(png(801, 10))}`,
    ],
    ["JPEG", `data:image/jpeg;base64,${paraBase64(jpeg(10, 10))}`],
    ["JPEG com tipo PNG", `data:image/png;base64,${paraBase64(jpeg(10, 10))}`],
    ["SVG", "data:image/svg+xml;base64,PHN2Zy8+"],
    ["base64 inválido", "data:image/png;base64,***"],
    ["sem base64", "data:image/png,abc"],
    ["endereço remoto", "https://exemplo.test/logo.png"],
    ["vazio", ""],
  ])("recusa %s", (_, url) => {
    expect(lerLogotipoDataUrl(url)).toBeNull();
  });
});
