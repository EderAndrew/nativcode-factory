import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T026 — User Story 1 (spec 008): custo de produção sem margem, cenários 1–9, estados do
// resultado de contracts/ui.md e mensagens de campo (FR-017, FR-018).

function painel(page: Page): Locator {
  return page.getByRole("region", { name: "Seu resultado" });
}

function custoTotal(page: Page): Locator {
  return painel(page)
    .locator("dt", { hasText: "Custo total de produção" })
    .locator("xpath=following-sibling::dd[1]");
}

function componente(page: Page, nome: string): Locator {
  return (
    painel(page)
      // Com custo > 0 a lista é a da composição (US3); com custo zero, a lista simples.
      .getByRole("list", {
        name: /^(Para onde vai cada real\?|Componentes do custo)$/,
      })
      .getByRole("listitem")
      .filter({ hasText: nome })
  );
}

async function preencher(page: Page, valores: Record<string, string>) {
  for (const [rotulo, texto] of Object.entries(valores))
    await page.getByLabel(rotulo, { exact: false }).first().fill(texto);
}

const MATERIAL = {
  "Preço do rolo": "100",
  "Peso líquido do rolo": "1000",
  "Material consumido": "80",
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("cenário 1: material de R$ 8,00 sem botão de calcular", async ({
  page,
}) => {
  await preencher(page, MATERIAL);
  await expect(componente(page, "Material")).toContainText("R$ 8,00");
  await expect(custoTotal(page)).toHaveText("R$ 8,00");
  await expect(page.getByRole("button", { name: /calcular/i })).toHaveCount(0);
});

test("cenário 2: 5 h, 150 W e R$ 1,00/kWh dão 0,75 kWh e R$ 0,75", async ({
  page,
}) => {
  await preencher(page, {
    ...MATERIAL,
    Horas: "5",
    Minutos: "0",
    "Potência média": "150",
    "Tarifa de energia": "1,00",
  });
  const energia = componente(page, "Energia");
  await expect(energia).toContainText("R$ 0,75");
  await expect(energia).toContainText("0,75 kWh");
  await expect(custoTotal(page)).toHaveText("R$ 8,75");
});

test("cenário 3 (C5): 5 h 30 min valem 5,5 h e o total arredonda uma vez", async ({
  page,
}) => {
  await preencher(page, {
    ...MATERIAL,
    Horas: "5",
    Minutos: "30",
    "Potência média": "150",
    "Tarifa de energia": "1.00",
  });
  const energia = componente(page, "Energia");
  await expect(energia).toContainText("R$ 0,83");
  await expect(energia).toContainText("0,83 kWh");
  await expect(custoTotal(page)).toHaveText("R$ 8,83");
});

test("cenário 4 (C4): energia vazia é não considerada, nunca R$ 0,00", async ({
  page,
}) => {
  await preencher(page, MATERIAL);
  const energia = componente(page, "Energia");
  await expect(energia).toContainText("não considerada");
  await expect(energia).not.toContainText("R$");
  await expect(custoTotal(page)).toHaveText("R$ 8,00");
});

test("cenário 5 (C11): energia incompleta indica o campo que falta", async ({
  page,
}) => {
  await preencher(page, { ...MATERIAL, Horas: "5", "Potência média": "150" });
  const energia = componente(page, "Energia");
  await expect(energia).toContainText("não considerada: falta a tarifa");
  await expect(energia).not.toContainText("R$");
  await expect(custoTotal(page)).toHaveText("R$ 8,00");

  await page.getByLabel("Potência média").fill("");
  await page.getByLabel("Horas").fill("");
  await page.getByLabel("Tarifa de energia").fill("1");
  await expect(energia).toContainText(
    "não considerada: faltam a potência média e o tempo de impressão",
  );
});

test("cenário 6: cada componente aparece, e os não considerados como tal", async ({
  page,
}) => {
  await preencher(page, MATERIAL);
  await expect(componente(page, "Material")).toContainText("R$ 8,00");
  await expect(componente(page, "Energia")).toContainText("não considerada");
  await expect(componente(page, "Desgaste")).toContainText(
    "não considerado: opção desligada",
  );
  await expect(componente(page, "Custos adicionais")).toContainText("R$ 0,00");
  await expect(custoTotal(page)).toHaveText("R$ 8,00");
});

test("cenário 7 (C2): sem margem, o custo aparece e nenhum preço é sugerido", async ({
  page,
}) => {
  await preencher(page, MATERIAL);
  await expect(custoTotal(page)).toHaveText("R$ 8,00");
  await expect(painel(page)).not.toContainText("Preço de venda sugerido");
});

test("C8: consumo maior que um rolo", async ({ page }) => {
  await preencher(page, {
    "Preço do rolo": "120",
    "Peso líquido do rolo": "1000",
    "Material consumido": "1250",
  });
  await expect(custoTotal(page)).toHaveText("R$ 150,00");
});

test("cenários 8 e 9: ajudas do consumo, do peso e da potência", async ({
  page,
}) => {
  await expect(
    page.getByLabel("Material consumido"),
  ).toHaveAccessibleDescription(
    /total do fatiador, com suportes, purga e desperdícios/,
  );
  await expect(
    page.getByLabel("Peso líquido do rolo"),
  ).toHaveAccessibleDescription(/sem a bobina vazia/);
  await expect(page.getByLabel("Potência média")).toHaveAccessibleDescription(
    /menor que a potência máxima da fonte/,
  );
});

test("estado inicial: orientação para preencher o material", async ({
  page,
}) => {
  await expect(painel(page)).toContainText(
    "Informe preço, peso e consumo do material para ver o custo.",
  );
  await expect(custoTotal(page)).toHaveCount(0);
  await verificarAcessibilidade(page);
});

test("campo inválido: o resultado pede correção antes da mensagem do campo", async ({
  page,
}) => {
  await preencher(page, MATERIAL);
  const consumo = page.getByLabel("Material consumido");
  await consumo.fill("8,0,0");
  await expect(painel(page)).toContainText(
    "Corrija o campo “Material consumido”.",
  );
  await expect(custoTotal(page)).toHaveCount(0);
  // Ainda digitando: sem mensagem e sem aria-invalid.
  await expect(consumo).toHaveAttribute("aria-invalid", "false");
  await expect(page.getByText("Use só um separador decimal")).toHaveCount(0);
});

test("mensagem ao sair do campo, ligada ao campo e removida quando válido", async ({
  page,
}) => {
  const preco = page.getByLabel("Preço do rolo");
  await preco.fill("1.000,50");
  await preco.blur();
  const mensagem = "Digite sem ponto de milhar: por exemplo, 1000 ou 1000,50.";
  await expect(page.getByText(mensagem)).toBeVisible();
  await expect(preco).toHaveAttribute("aria-invalid", "true");
  await expect(preco).toHaveAccessibleDescription(new RegExp(mensagem));
  await verificarAcessibilidade(page);

  await preco.fill("1000,50");
  await expect(page.getByText(mensagem)).toHaveCount(0);
  await expect(preco).toHaveAttribute("aria-invalid", "false");
  await expect(preco).not.toHaveAccessibleDescription(new RegExp(mensagem));
});

test("mensagem após 1 s de pausa na digitação, sem sair do campo", async ({
  page,
}) => {
  const minutos = page.getByLabel("Minutos");
  await minutos.fill("75");
  await expect(minutos).toBeFocused();
  await expect(page.getByText("Use de 0 a 59 minutos.")).toBeVisible({
    timeout: 3_000,
  });
  await expect(minutos).toHaveAttribute("aria-invalid", "true");
});

test("erro anunciado pela região polite depois do blur", async ({ page }) => {
  const peso = page.getByLabel("Peso líquido do rolo");
  await peso.fill("-5");
  await peso.blur();
  await expect(page.locator("#anuncio-erros")).toHaveText(
    /Peso líquido do rolo.*Use um valor positivo\./,
  );
});

test("tempo zero com energia em uso: mensagem no grupo de tempo", async ({
  page,
}) => {
  await preencher(page, {
    ...MATERIAL,
    Horas: "0",
    Minutos: "0",
    "Potência média": "150",
    "Tarifa de energia": "1",
  });
  await page.getByLabel("Minutos").blur();
  await expect(painel(page)).toContainText(
    "Corrija o campo “Tempo de impressão”.",
  );
  const mensagem =
    "Informe um tempo maior que zero para calcular energia e desgaste.";
  await expect(page.getByText(mensagem)).toBeVisible();
  await expect(page.getByLabel("Horas")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

test("C10: custo zero mostra R$ 0,00 e pede revisão", async ({ page }) => {
  await preencher(page, {
    "Preço do rolo": "0",
    "Peso líquido do rolo": "1000",
    "Material consumido": "50",
  });
  await expect(custoTotal(page)).toHaveText("R$ 0,00");
  await expect(painel(page)).toContainText(
    "Revise os dados: com custo zero não há preço a sugerir.",
  );
});

test("o resultado é anunciado em role=status depois da pausa", async ({
  page,
}) => {
  await preencher(page, MATERIAL);
  // Sem margem, o anúncio inclui a orientação do preço (research §6; US2).
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Custo total R$ 8,00. Informe a margem desejada para ver o preço. Pode ser 0%.",
    { timeout: 3_000 },
  );
});

test("nenhuma rota de conta e axe sem violações com resultado", async ({
  page,
}) => {
  await preencher(page, { ...MATERIAL, Horas: "5", "Potência média": "150" });
  await expect(
    page.getByRole("link", { name: /entrar|cadastr|login|conta/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /entrar|cadastr|login|conta/i }),
  ).toHaveCount(0);
  await verificarAcessibilidade(page);
});
