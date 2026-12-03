import { defineConfig, devices } from "@playwright/test";

// Porta própria, diferente da do Precifica (4173), para os dois E2E não se cruzarem.
const PORTA = 4174;

// E2E no build estático (`out/`), só Chromium, em celular e computador (research.md §14).
// Rode `pnpm build` antes: `turbo run test:e2e` já faz isso (depende de `build`).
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
      name: "computador",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: {
    command: `node e2e/serve-static.mjs ${PORTA}`,
    url: `http://127.0.0.1:${PORTA}/`,
    reuseExistingServer: !process.env.CI,
  },
});
