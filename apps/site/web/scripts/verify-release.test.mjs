import { spawnSync } from "node:child_process";
import process from "node:process";
import { URL, fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Spec 004 (T041, FR-020): `verify:release` falha até a confirmação do envio e nunca
// imprime endereços de e-mail.
const SCRIPT = fileURLToPath(new URL("./verify-release.mjs", import.meta.url));

function rodar(...args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
  return { codigo: r.status, saida: `${r.stdout}${r.stderr}` };
}

describe("verify:release", () => {
  it("sem --envio-confirmado: falha e explica o que rodar no servidor", () => {
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain("Publicação bloqueada:");
    expect(r.saida).toContain("Envio do formulário de contato não confirmado.");
    expect(r.saida).toContain("pnpm --filter @nativcode/site-api enviar-teste");
  });

  it("com --envio-confirmado: sem bloqueio automático", () => {
    const r = rodar("--envio-confirmado");
    expect(r.codigo).toBe(0);
    expect(r.saida).toContain("Nenhum bloqueio automático.");
  });

  it("nenhum endereço de e-mail na saída", () => {
    for (const r of [rodar(), rodar("--envio-confirmado")]) {
      expect(r.saida).not.toMatch(/[^\s@]+@[^\s@]+\.[^\s@]+/);
    }
  });
});
