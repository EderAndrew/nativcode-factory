import { defineConfig, devices } from "@playwright/test";

const PORTA = 4175;

// E2E no build estático (`out/`), só Chromium, em celular e computador (spec 006, research §20).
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
