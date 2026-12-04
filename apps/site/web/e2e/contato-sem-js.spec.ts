import { expect, test } from "@playwright/test";

import { marcaUnica, mensagensCom, origemUnica } from "./contato-servico";
import { abrir, verificarAcessibilidade } from "./helpers";

// Spec 004, US2 — envio sem JavaScript (FR-008; contracts/ui.md, "Páginas de resultado
// (sem JavaScript)"). O formulário é um `<form method="post">` comum e o serviço responde
// com 303 para uma página estática do site.

test.use({ javaScriptEnabled: false });

const BASE = "http://127.0.0.1:4174";

const PAGINAS = [
  {
    rota: "/contato/enviado/",
    h1: "Mensagem enviada",
    texto: "Vamos responder no e-mail que você informou.",
  },
  {
    rota: "/contato/erro/",
    h1: "Mensagem não enviada",
    texto:
      "Não foi possível enviar sua mensagem. Volte ao formulário, confira os campos e tente de novo.",
  },
  {
    rota: "/contato/aguarde/",
    h1: "Aguarde um pouco",
    texto:
      "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde.",
  },
] as const;

test.beforeEach(async ({ page }) => {
  await origemUnica(page);
});

test("envio válido leva a /contato/enviado/ e a mensagem chega", async ({
  page,
}) => {
  await abrir(page);
  const form = page.locator('form[action="/api/contato"]');
  // Sem JavaScript, a validação nativa continua ativa.
  await expect(form).not.toHaveAttribute("novalidate", /.*/);
  const marca = marcaUnica();
  await page.getByLabel("Seu e-mail").fill("visitante@exemplo.test");
  await page.getByLabel("Título").fill(`Sem JS ${marca}`);
  await page
    .getByLabel("Mensagem")
    .fill("Mensagem enviada sem JavaScript no navegador.");
  await page.getByRole("button", { name: "Enviar mensagem" }).click();

  await expect(page).toHaveURL(`${BASE}/contato/enviado/`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Mensagem enviada" }),
  ).toBeVisible();
  await expect.poll(async () => (await mensagensCom(marca)).length).toBe(1);
});

test("título curto enviado direto ao serviço leva a /contato/erro/", async ({
  page,
}) => {
  // Fora do navegador, sem a validação nativa: só o serviço decide (FR-003).
  const resposta = await page.request.post("/api/contato", {
    form: {
      email: "visitante@exemplo.test",
      titulo: "Oi",
      mensagem: "Uma mensagem longa o bastante.",
      site_web: "",
    },
    headers: { Origin: BASE },
    maxRedirects: 0,
  });
  expect(resposta.status()).toBe(303);
  const destino = resposta.headers()["location"] ?? "";
  expect(destino).toBe("/contato/erro/?motivo=invalido");

  await page.goto(destino);
  await expect(
    page.getByRole("heading", { level: 1, name: "Mensagem não enviada" }),
  ).toBeVisible();
});

for (const { rota, h1, texto } of PAGINAS) {
  test(`página ${rota}: h1, texto, volta ao formulário e noindex`, async ({
    page,
  }) => {
    await abrir(page, rota);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.getByRole("main")).toContainText(texto);
    await expect(
      page.getByRole("main").getByRole("link", {
        name: "Voltar para o formulário",
      }),
    ).toHaveAttribute("href", "/#contato");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    await expect(page).toHaveTitle(new RegExp(`^${h1} — NativCode$`));
    // Cabeçalho e rodapé do site.
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });
}

// O axe roda como script na página: aqui, com JavaScript. As páginas são estáticas e
// iguais com ou sem ele.
test.describe("axe nas páginas de resultado", () => {
  test.use({ javaScriptEnabled: true });
  for (const { rota } of PAGINAS) {
    for (const tema of ["light", "dark"] as const) {
      test(`${rota}, tema ${tema}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: tema });
        await abrir(page, rota);
        await verificarAcessibilidade(page);
      });
    }
  }
});

test("as páginas de resultado não estão no sitemap", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).not.toContain("/contato/");
});
