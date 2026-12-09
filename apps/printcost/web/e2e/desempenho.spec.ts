import { expect, test } from "@playwright/test";

// T053 — Desempenho (SC-006; NFR-001; research §21): com a CPU reduzida 4× (CDP), o novo
// custo aparece até 100 ms depois da digitação. O tempo é medido na página, entre o
// `keydown` e a mudança do texto do custo total (MutationObserver).

const LIMITE_MS = 100;
/** Teclas no campo "Material consumido" (começa em 8 g): 80, 8, 85, 8, 89, 8. */
const AMOSTRAS = ["0", "Backspace", "5", "Backspace", "9", "Backspace"];

test("custo atualizado em até 100 ms com CPU 4× mais lenta", async ({
  page,
  context,
}) => {
  await page.goto("/");
  for (const [id, texto] of Object.entries({
    precoRolo: "100",
    pesoRolo: "1000",
    horas: "5",
    minutos: "0",
    potencia: "150",
    tarifa: "1,00",
    margem: "30",
  }))
    await page.locator(`#${id}`).fill(texto);
  await page.locator("#consumo").fill("8");
  await expect(
    page.getByText("Custo total de produção", { exact: true }),
  ).toBeVisible();

  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  // Mede cada tecla: do `keydown` (captura) até o texto do custo mudar.
  await page.evaluate(() => {
    const janela = window as unknown as {
      tempos: number[];
      inicio: number;
    };
    janela.tempos = [];
    janela.inicio = 0;
    document.addEventListener(
      "keydown",
      () => {
        janela.inicio = performance.now();
      },
      { capture: true },
    );
    const dt = [...document.querySelectorAll("dt")].find(
      (el) => el.textContent?.trim() === "Custo total de produção",
    );
    const dd = dt?.nextElementSibling;
    if (!dd) throw new Error("custo total não encontrado");
    new MutationObserver(() => {
      if (janela.inicio > 0) {
        janela.tempos.push(performance.now() - janela.inicio);
        janela.inicio = 0;
      }
    }).observe(dd, { childList: true, characterData: true, subtree: true });
  });

  await page.locator("#consumo").focus();
  await page.keyboard.press("End");
  for (const tecla of AMOSTRAS) {
    await page.keyboard.press(tecla);
    await page.waitForTimeout(150);
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  const tempos = await page.evaluate(
    () => (window as unknown as { tempos: number[] }).tempos,
  );
  test.info().annotations.push({
    type: "tempos (ms)",
    description: tempos.map((t) => t.toFixed(1)).join(", "),
  });
  expect(tempos).toHaveLength(AMOSTRAS.length);
  expect(Math.max(...tempos)).toBeLessThanOrEqual(LIMITE_MS);
});
