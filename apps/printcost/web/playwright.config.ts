import { defineConfig, devices } from "@playwright/test";

const PORTA = 4177;

// E2E no build estático (`out/`), só Chromium, em 320, 390 e 1440 px (plan.md,
// "Estratégia de testes"). Rode `pnpm build` antes: `turbo run test:e2e` já faz isso
// (depende de `build`).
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
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 320, height: 640 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "celular-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "computador",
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
