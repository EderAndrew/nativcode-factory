import { defineConfig, devices } from "@playwright/test";

const PORTA = 4176;
const EVIDENCIAS = "**/evidencias.spec.ts";

// E2E no build estático (`out/`), só Chromium, em 320, 390 e 1440 px (plan.md,
// "Estratégia de testes"). Rode `pnpm build` antes: `turbo run test:e2e` já faz isso
// (depende de `build`). O projeto `evidencias` gera as capturas e PDFs de research §28 e
// fica fora do `test:e2e` (que nomeia os três projetos); roda com o script `evidencias`.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${PORTA}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "celular",
      testIgnore: EVIDENCIAS,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 320, height: 640 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "celular-390",
      testIgnore: EVIDENCIAS,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "computador",
      testIgnore: EVIDENCIAS,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "evidencias",
      testMatch: EVIDENCIAS,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: `node e2e/serve-static.mjs ${PORTA}`,
    url: `http://127.0.0.1:${PORTA}/`,
    reuseExistingServer: !process.env.CI,
  },
});
