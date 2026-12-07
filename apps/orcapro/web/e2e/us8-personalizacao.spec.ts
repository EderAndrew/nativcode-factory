import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  anuncio,
  lerPdf,
  preencherObrigatorios,
  secao,
  verificarAcessibilidade,
} from "./helpers";

// T059 — US8: personalizar o documento (spec US8, cenários 1–5; FR-028 a FR-031; E24,
// E25; NFR-016; contracts/ui.md, "Logotipo" e "Cor de destaque"; research §13, §15).
// As imagens são geradas no próprio teste (canvas do navegador ou bytes montados aqui):
// nenhuma imagem de terceiros. Dados fictícios.

const MENSAGENS = {
  formato: "Formato não aceito. Envie PNG, JPEG ou WebP.",
  grande: "Arquivo acima de 2 MB.",
  dimensoes: "Imagem grande demais (máximo de 6000 px por lado).",
  ilegivel: "Não foi possível ler a imagem.",
  cor: "Essa cor fica clara demais no documento. Escolha uma cor mais escura.",
} as const;

interface Imagem {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

const personalizacao = (page: Page) => secao(page, "Personalização");
const folha = (page: Page) => page.locator("#previa-folha article");
const logoNaPrevia = (page: Page) =>
  folha(page).getByRole("img", { name: "Logotipo do fornecedor" });
const miniatura = (page: Page) =>
  personalizacao(page).getByRole("img", { name: "Logotipo carregado" });
const enviar = (page: Page) =>
  personalizacao(page).getByRole("button", {
    name: "Enviar logotipo",
    exact: true,
  });
const substituir = (page: Page) =>
  personalizacao(page).getByRole("button", { name: "Substituir", exact: true });
const remover = (page: Page) =>
  personalizacao(page).getByRole("button", { name: "Remover", exact: true });
const erroLogotipo = (page: Page) =>
  personalizacao(page).locator('[data-erro="logotipo"]');
const cores = (page: Page) =>
  personalizacao(page).getByRole("group", {
    name: "Cor de destaque do documento",
  });
const outraCor = (page: Page) => cores(page).getByLabel("Outra cor");
const assinatura = (page: Page) =>
  personalizacao(page).getByRole("checkbox", {
    name: "Incluir espaço para assinatura do fornecedor",
  });
const aceite = (page: Page) =>
  personalizacao(page).getByRole("checkbox", {
    name: "Incluir espaço para aceite do cliente",
  });

async function abrirPersonalizacao(page: Page): Promise<Locator> {
  const s = personalizacao(page);
  if (!(await s.evaluate((d) => (d as HTMLDetailsElement).open))) {
    await s.locator(":scope > summary").click();
  }
  await expect(enviar(page).or(substituir(page))).toBeVisible();
  return s;
}

/** Escolhe o arquivo pelo seletor do navegador, a partir do botão indicado. */
async function escolher(
  page: Page,
  botao: Locator,
  imagem: Imagem,
): Promise<void> {
  const seletor = page.waitForEvent("filechooser");
  await botao.click();
  await (await seletor).setFiles(imagem);
}

/**
 * Imagem desenhada num canvas do navegador e exportada no formato pedido. O desenho tem
 * um quadro opaco no centro; com `transparente`, as bordas ficam sem preenchimento.
 */
async function desenhar(
  page: Page,
  tipo: "image/png" | "image/jpeg" | "image/webp",
  largura: number,
  altura: number,
  transparente = false,
): Promise<Imagem> {
  const base64 = await page.evaluate(
    ({ tipo, largura, altura, transparente }) => {
      const canvas = document.createElement("canvas");
      canvas.width = largura;
      canvas.height = altura;
      const c = canvas.getContext("2d");
      if (!c) throw new Error("Sem canvas 2D.");
      if (!transparente) {
        c.fillStyle = "#FFFFFF";
        c.fillRect(0, 0, largura, altura);
      }
      c.fillStyle = "#1D4ED8";
      c.fillRect(largura / 4, altura / 4, largura / 2, altura / 2);
      const url = canvas.toDataURL(tipo, 0.9);
      if (!url.startsWith(`data:${tipo};`)) {
        throw new Error(`O navegador não exportou ${tipo}.`);
      }
      return url.slice(url.indexOf(",") + 1);
    },
    { tipo, largura, altura, transparente },
  );
  const extensao = tipo.slice("image/".length).replace("jpeg", "jpg");
  return {
    name: `logo-teste.${extensao}`,
    mimeType: tipo,
    buffer: Buffer.from(base64, "base64"),
  };
}

const ASSINATURA_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

/** Só o cabeçalho de um PNG (IHDR) com as dimensões dadas; o resto, opcional. */
function cabecalhoPng(largura: number, altura: number, resto = 0): Buffer {
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write("IHDR", 4, "latin1");
  ihdr.writeUInt32BE(largura, 8);
  ihdr.writeUInt32BE(altura, 12);
  ihdr.set([8, 6, 0, 0, 0], 16); // 8 bits, RGBA; CRC zerado (inválido)
  return Buffer.concat([ASSINATURA_PNG, ihdr, Buffer.alloc(resto, 0x41)]);
}

/** Cor de destaque aplicada à folha da prévia (`--cor-documento`). */
const corDaFolha = (page: Page) =>
  folha(page)
    .first()
    .evaluate((a) =>
      (a as HTMLElement).style.getPropertyValue("--cor-documento"),
    );

/** Tokens da interface que a cor do documento nunca pode mudar (FR-030). */
const tokensDaInterface = (page: Page) =>
  page.evaluate(() => {
    const estilo = getComputedStyle(document.documentElement);
    const botao = document.querySelector("#previa button.bg-primaria");
    return {
      primaria: estilo.getPropertyValue("--primaria"),
      secundaria: estilo.getPropertyValue("--secundaria"),
      fundo: getComputedStyle(document.body).backgroundColor,
      botao: botao ? getComputedStyle(botao).backgroundColor : "",
    };
  });

async function baixarPdf(page: Page) {
  const download = page.waitForEvent("download");
  await page
    .locator("#previa")
    .getByRole("button", { name: "Baixar PDF" })
    .click();
  const bytes = await readFile(await (await download).path());
  return { bytes, ...(await lerPdf(bytes)) };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await preencherObrigatorios(page);
});

test.describe("cenário 1: logotipo aceito, com miniatura, prévia e PDF", () => {
  for (const tipo of ["image/png", "image/jpeg", "image/webp"] as const) {
    test(`${tipo}: miniatura, prévia e PDF com a proporção preservada`, async ({
      page,
    }) => {
      await abrirPersonalizacao(page);
      const imagem = await desenhar(page, tipo, 300, 100);
      await escolher(page, enviar(page), imagem);

      await expect(miniatura(page)).toBeVisible();
      await expect(anuncio(page)).toHaveText("Logotipo carregado.");
      await expect(substituir(page)).toBeVisible();
      await expect(remover(page)).toBeVisible();
      await expect(erroLogotipo(page)).toHaveCount(0);

      // Reencodado em PNG, com a proporção de origem (3:1) na miniatura e na prévia.
      const logo = logoNaPrevia(page);
      await expect(logo).toBeVisible();
      const medidas = await logo.evaluate((img) => {
        const i = img as HTMLImageElement;
        const r = i.getBoundingClientRect();
        return {
          src: i.src.slice(0, 22),
          natural: i.naturalWidth / i.naturalHeight,
          exibida: r.width / r.height,
        };
      });
      expect(medidas.src).toBe("data:image/png;base64,");
      expect(medidas.natural).toBeCloseTo(3, 2);
      expect(medidas.exibida).toBeCloseTo(3, 1);
      // Área da imagem, sem o respiro e a borda da miniatura.
      const proporcaoMiniatura = await miniatura(page).evaluate((img) => {
        const r = img.getBoundingClientRect();
        const e = getComputedStyle(img);
        const px = (...v: string[]) => v.reduce((s, x) => s + parseFloat(x), 0);
        return (
          (r.width -
            px(
              e.paddingLeft,
              e.paddingRight,
              e.borderLeftWidth,
              e.borderRightWidth,
            )) /
          (r.height -
            px(
              e.paddingTop,
              e.paddingBottom,
              e.borderTopWidth,
              e.borderBottomWidth,
            ))
        );
      });
      expect(proporcaoMiniatura).toBeCloseTo(3, 1);

      const pdf = await baixarPdf(page);
      expect(pdf.bytes.toString("latin1")).toMatch(/\/Subtype\s*\/Image/);
    });
  }

  test("PNG transparente mantém a transparência", async ({ page }) => {
    await abrirPersonalizacao(page);
    await escolher(
      page,
      enviar(page),
      await desenhar(page, "image/png", 200, 200, true),
    );
    await expect(miniatura(page)).toBeVisible();
    const alfas = await miniatura(page).evaluate(async (img) => {
      const i = img as HTMLImageElement;
      await i.decode();
      const canvas = document.createElement("canvas");
      canvas.width = i.naturalWidth;
      canvas.height = i.naturalHeight;
      const c = canvas.getContext("2d");
      if (!c) throw new Error("Sem canvas 2D.");
      c.drawImage(i, 0, 0);
      const canto = c.getImageData(1, 1, 1, 1).data[3];
      const centro = c.getImageData(
        Math.floor(i.naturalWidth / 2),
        Math.floor(i.naturalHeight / 2),
        1,
        1,
      ).data[3];
      return { canto, centro };
    });
    expect(alfas).toEqual({ canto: 0, centro: 255 });
  });

  test("E24: imagem grande é reduzida a 800 px no lado maior, sem distorção", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    await escolher(
      page,
      enviar(page),
      await desenhar(page, "image/png", 2400, 600),
    );
    await expect(miniatura(page)).toBeVisible();
    const natural = await logoNaPrevia(page).evaluate((img) => [
      (img as HTMLImageElement).naturalWidth,
      (img as HTMLImageElement).naturalHeight,
    ]);
    expect(natural).toEqual([800, 200]);
  });

  test("substituir troca o logotipo; remover tira da prévia e devolve o foco", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    await escolher(
      page,
      enviar(page),
      await desenhar(page, "image/png", 300, 100),
    );
    await expect(miniatura(page)).toBeVisible();
    await escolher(
      page,
      substituir(page),
      await desenhar(page, "image/jpeg", 100, 200),
    );
    await expect
      .poll(() =>
        logoNaPrevia(page).evaluate(
          (img) =>
            (img as HTMLImageElement).naturalWidth /
            (img as HTMLImageElement).naturalHeight,
        ),
      )
      .toBeCloseTo(0.5, 2);

    await remover(page).click();
    await expect(miniatura(page)).toHaveCount(0);
    await expect(logoNaPrevia(page)).toHaveCount(0);
    await expect(anuncio(page)).toHaveText("Logotipo removido.");
    await expect(enviar(page)).toBeFocused();
  });

  test("bytes do logotipo em nenhuma requisição", async ({ page }) => {
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      const corpo = r.postDataBuffer();
      requisicoes.push(
        [r.url(), corpo ? corpo.toString("latin1") : ""].join("\n"),
      );
    });
    await abrirPersonalizacao(page);
    const imagem = await desenhar(page, "image/png", 300, 100);
    await escolher(page, enviar(page), imagem);
    await expect(miniatura(page)).toBeVisible();
    const dataUrl = await miniatura(page).getAttribute("src");
    await baixarPdf(page);

    const base64 = (dataUrl ?? "").slice("data:image/png;base64,".length);
    const trechos = [
      base64.slice(0, 64),
      base64.slice(-64),
      imagem.buffer.toString("base64").slice(0, 64),
      imagem.buffer.subarray(0, 48).toString("latin1"),
    ];
    expect(base64.length).toBeGreaterThan(64);
    for (const r of requisicoes) {
      expect(r.startsWith("data:")).toBe(false);
      for (const t of trechos) expect(r.includes(t)).toBe(false);
    }
  });
});

test.describe("cenário 2: arquivos recusados com mensagem; o anterior fica", () => {
  const recusas: readonly [string, () => Imagem, string][] = [
    [
      "SVG",
      () => ({
        name: "logo.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
        ),
      }),
      MENSAGENS.formato,
    ],
    [
      "texto renomeado para .png",
      () => ({
        name: "foto.png",
        mimeType: "image/png",
        buffer: Buffer.from("isto não é uma imagem"),
      }),
      MENSAGENS.formato,
    ],
    [
      "acima de 2 MB",
      () => ({
        name: "grande.png",
        mimeType: "image/png",
        buffer: cabecalhoPng(100, 100, 2 * 1024 * 1024),
      }),
      MENSAGENS.grande,
    ],
    [
      "7000 px num lado",
      () => ({
        name: "largo.png",
        mimeType: "image/png",
        buffer: cabecalhoPng(7000, 10),
      }),
      MENSAGENS.dimensoes,
    ],
    [
      "E25: cabeçalho de PNG com conteúdo inválido",
      () => ({
        name: "quebrado.png",
        mimeType: "image/png",
        buffer: cabecalhoPng(40, 40, 200),
      }),
      MENSAGENS.ilegivel,
    ],
  ];

  for (const [nome, criar, mensagem] of recusas) {
    test(`${nome}: recusado, com o logotipo anterior mantido`, async ({
      page,
    }) => {
      await abrirPersonalizacao(page);
      await escolher(
        page,
        enviar(page),
        await desenhar(page, "image/png", 300, 100),
      );
      await expect(miniatura(page)).toBeVisible();
      const antes = await miniatura(page).getAttribute("src");

      await escolher(page, substituir(page), criar());
      await expect(erroLogotipo(page)).toHaveText(mensagem);
      await expect(anuncio(page)).toHaveText(mensagem);
      await expect(miniatura(page)).toHaveAttribute("src", antes ?? "");
      await expect(logoNaPrevia(page)).toHaveAttribute("src", antes ?? "");
      await expect(substituir(page)).toHaveAttribute(
        "aria-describedby",
        /logotipo-erro/,
      );
    });
  }

  test("recusa sem logotipo anterior: continua sem logotipo; um válido limpa o erro", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    await escolher(page, enviar(page), {
      name: "logo.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    });
    await expect(erroLogotipo(page)).toHaveText(MENSAGENS.formato);
    await expect(miniatura(page)).toHaveCount(0);
    await expect(logoNaPrevia(page)).toHaveCount(0);
    await verificarAcessibilidade(page);

    await escolher(
      page,
      enviar(page),
      await desenhar(page, "image/webp", 120, 60),
    );
    await expect(miniatura(page)).toBeVisible();
    await expect(erroLogotipo(page)).toHaveCount(0);
  });
});

test.describe("cenários 3 e 4: cor de destaque só no documento", () => {
  test("oito cores sugeridas, a primeira é a padrão; a escolhida muda só a folha", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    const radios = cores(page).getByRole("radio");
    await expect(radios).toHaveCount(8);
    await expect(
      cores(page).getByRole("radio", { name: "Laranja (padrão)" }),
    ).toBeChecked();
    await expect(
      personalizacao(page).getByText(
        "A cor muda só o orçamento, não o OrçaPro.",
      ),
    ).toBeVisible();
    expect(await corDaFolha(page)).toBe("#C2410C");
    const antes = await tokensDaInterface(page);

    await cores(page).getByRole("radio", { name: "Azul" }).check();
    await expect.poll(() => corDaFolha(page)).toBe("#1D4ED8");
    expect(await tokensDaInterface(page)).toEqual(antes);

    // Os textos em destaque da folha usam a cor escolhida.
    const emDestaque = await folha(page)
      .first()
      .locator(".folha-texto")
      .evaluateAll(
        (spans) =>
          spans.filter((s) => getComputedStyle(s).color === "rgb(29, 78, 216)")
            .length,
      );
    expect(emDestaque).toBeGreaterThan(0);

    // "Outra cor" aceita uma cor escura e desmarca as sugeridas.
    await outraCor(page).fill("#14532d");
    await expect.poll(() => corDaFolha(page)).toBe("#14532D");
    await expect(cores(page).getByRole("radio", { checked: true })).toHaveCount(
      0,
    );
    expect(await tokensDaInterface(page)).toEqual(antes);
    await verificarAcessibilidade(page);
  });

  test("#FDE68A é recusada com explicação e a cor anterior fica", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    await cores(page).getByRole("radio", { name: "Roxo" }).check();
    await expect.poll(() => corDaFolha(page)).toBe("#6D28D9");

    await outraCor(page).fill("#fde68a");
    const erro = cores(page).locator('[data-erro="cor"]');
    await expect(erro).toHaveText(MENSAGENS.cor);
    await expect(anuncio(page)).toHaveText(MENSAGENS.cor);
    expect(await corDaFolha(page)).toBe("#6D28D9");
    await expect(
      cores(page).getByRole("radio", { name: "Roxo" }),
    ).toBeChecked();
    await expect(outraCor(page)).toHaveValue("#6d28d9");
    await expect(outraCor(page)).toHaveAttribute(
      "aria-describedby",
      /cor-erro/,
    );
    await verificarAcessibilidade(page);

    // Uma cor aceita limpa a mensagem.
    await cores(page).getByRole("radio", { name: "Grafite" }).check();
    await expect(erro).toHaveCount(0);
    await expect.poll(() => corDaFolha(page)).toBe("#334155");
  });
});

test.describe("cenário 5: espaços de assinatura e de aceite", () => {
  test("desligados por padrão; ligados, o documento termina com eles, inteiros", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    await expect(assinatura(page)).not.toBeChecked();
    await expect(aceite(page)).not.toBeChecked();
    const textoDaPrevia = () => folha(page).last().innerText();
    expect(await textoDaPrevia()).not.toContain("Assinatura do fornecedor");

    await assinatura(page).check();
    await aceite(page).check();
    await expect.poll(textoDaPrevia).toContain("Assinatura do fornecedor");
    const previa = await textoDaPrevia();
    expect(previa).toContain("Aceite do cliente");
    // Depois do total, no fim do documento.
    expect(previa.indexOf("Assinatura do fornecedor")).toBeGreaterThan(
      previa.lastIndexOf("Total"),
    );

    const pdf = await baixarPdf(page);
    const ultima = pdf.porPagina[pdf.paginas - 1] ?? "";
    // Bloco inteiro na última página: nome, legendas e a linha da data.
    for (const t of [
      "Conceição Reformas Ltda.",
      "Assinatura do fornecedor",
      "Aceite do cliente",
      "Mário Araújo",
      "Data: ____/____/______",
    ]) {
      expect(ultima).toContain(t);
    }
    expect(ultima.indexOf("Assinatura do fornecedor")).toBeGreaterThan(
      ultima.lastIndexOf("Total"),
    );

    await assinatura(page).uncheck();
    await aceite(page).uncheck();
    await expect.poll(textoDaPrevia).not.toContain("Aceite do cliente");
    const sem = await baixarPdf(page);
    expect(sem.texto).not.toContain("Assinatura do fornecedor");
    expect(sem.texto).not.toContain("Aceite do cliente");
  });

  test("só o aceite do cliente aparece quando só ele está ligado", async ({
    page,
  }) => {
    await abrirPersonalizacao(page);
    await aceite(page).check();
    await expect
      .poll(() => folha(page).last().innerText())
      .toContain("Aceite do cliente");
    expect(await folha(page).last().innerText()).not.toContain(
      "Assinatura do fornecedor",
    );
  });
});

test("resumo da seção fechada e acessibilidade da seção (FR-009)", async ({
  page,
}) => {
  const s = await abrirPersonalizacao(page);
  await escolher(
    page,
    enviar(page),
    await desenhar(page, "image/png", 300, 100),
  );
  await expect(miniatura(page)).toBeVisible();
  await cores(page).getByRole("radio", { name: "Verde-petróleo" }).check();
  await assinatura(page).check();
  await verificarAcessibilidade(page);

  await s.locator(":scope > summary").click();
  await expect(s.locator(":scope > summary")).toContainText(
    "Com logotipo · cor verde-petróleo · assinatura do fornecedor",
  );
});
