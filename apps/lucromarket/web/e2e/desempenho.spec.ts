import { gzipSync } from "node:zlib";

import { expect, test, type Page } from "@playwright/test";

import { campo, preencherLucro, ROTULOS_LUCRO } from "./helpers";

// T054 — Desempenho (SC-012; plan.md, "Metas"): com a CPU reduzida 4× (CDP), o novo lucro
// aparece até 100 ms depois da tecla, também no pior caso da busca do preço de equilíbrio
// (comissão + impostos = 99,99%). O tempo é medido na página, entre o `keydown` e a
// mudança do texto do cartão principal (MutationObserver). E o JS inicial da página, somado
// e comprimido com gzip, fica em até 200 KB.

const LIMITE_MS = 100;
const LIMITE_JS_GZIP = 200 * 1024;
/** Teclas no campo "Outros custos" (começa em 5): 50, 5, 57, 5, 59, 5. */
const AMOSTRAS = ["0", "Backspace", "7", "Backspace", "9", "Backspace"];

async function medir(page: Page): Promise<number[]> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.evaluate(() => {
    const janela = window as unknown as { tempos: number[]; inicio: number };
    janela.tempos = [];
    janela.inicio = 0;
    document.addEventListener(
      "keydown",
      () => {
        janela.inicio = performance.now();
      },
      { capture: true },
    );
    // O cartão principal (lucro, equilíbrio ou prejuízo; a classe muda com o estado).
    const painel = document.querySelector(".painel");
    if (!painel) throw new Error("cartão principal não encontrado");
    new MutationObserver(() => {
      if (janela.inicio > 0) {
        janela.tempos.push(performance.now() - janela.inicio);
        janela.inicio = 0;
      }
    }).observe(painel, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });

  await campo(page, ROTULOS_LUCRO.outros).focus();
  await page.keyboard.press("End");
  for (const tecla of AMOSTRAS) {
    await page.keyboard.press(tecla);
    await page.waitForTimeout(150);
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  return page.evaluate(
    () => (window as unknown as { tempos: number[] }).tempos,
  );
}

function registrar(tempos: number[]) {
  test.info().annotations.push({
    type: "tempos (ms)",
    description: tempos.map((t) => t.toFixed(1)).join(", "),
  });
}

test("lucro atualizado em até 100 ms com CPU 4× mais lenta", async ({
  page,
}) => {
  await page.goto("/");
  await preencherLucro(page, {
    precoVenda: "129,90",
    comissao: "16",
    tarifaFixa: "4",
    impostos: "6",
    custoProduto: "48",
    frete: "12",
    embalagem: "3,50",
    outros: "5",
  });
  const tempos = await medir(page);
  registrar(tempos);
  expect(tempos).toHaveLength(AMOSTRAS.length);
  expect(Math.max(...tempos)).toBeLessThanOrEqual(LIMITE_MS);
});

test("pior caso da busca (comissão + impostos = 99,99%): até 100 ms", async ({
  page,
}) => {
  await page.goto("/");
  await preencherLucro(page, {
    precoVenda: "129,90",
    comissao: "99",
    impostos: "0,99",
    custoProduto: "48",
    outros: "5",
  });
  const tempos = await medir(page);
  registrar(tempos);
  expect(tempos).toHaveLength(AMOSTRAS.length);
  expect(Math.max(...tempos)).toBeLessThanOrEqual(LIMITE_MS);
});

test("JS inicial da calculadora: até 200 KB com gzip", async ({ page }) => {
  const corpos: Promise<Buffer>[] = [];
  page.on("response", (resposta) => {
    if (resposta.request().resourceType() === "script")
      corpos.push(resposta.body());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const total = (await Promise.all(corpos)).reduce(
    (soma, corpo) => soma + gzipSync(corpo, { level: 9 }).length,
    0,
  );
  test.info().annotations.push({
    type: "JS inicial (gzip)",
    description: `${(total / 1024).toFixed(1)} KB em ${corpos.length} arquivos`,
  });
  expect(corpos.length).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(LIMITE_JS_GZIP);
});
