import { fileURLToPath } from "node:url";

import { defineConfig, devices } from "@playwright/test";

import { ARQUIVO_DE_MENSAGENS, DESTINO_DE_TESTE } from "./e2e/contato-servico";

// Porta própria, diferente da do Precifica (4173), para os dois E2E não se cruzarem.
const PORTA = 4174;
// Serviço de envio do contato (spec 004), com transporte em arquivo: nada sai por e-mail.
const PORTA_API = 4311;
const SERVIDOR_API = fileURLToPath(
  import.meta.resolve("@nativcode/site-api/servidor"),
);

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
  webServer: [
    {
      command: `node "${SERVIDOR_API}"`,
      url: `http://127.0.0.1:${PORTA_API}/api/contato/saude`,
      reuseExistingServer: false,
      env: {
        PORTA: String(PORTA_API),
        CONTATO_DESTINO: DESTINO_DE_TESTE,
        ORIGEM_PERMITIDA: `http://127.0.0.1:${PORTA}`,
        CONTATO_TRANSPORTE: `arquivo:${ARQUIVO_DE_MENSAGENS}`,
      },
    },
    {
      command: `node e2e/serve-static.mjs ${PORTA} --api ${PORTA_API}`,
      url: `http://127.0.0.1:${PORTA}/`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
