import { defineConfig } from "vitest/config";

export default defineConfig({
  // O tsconfig usa `jsx: "preserve"` (o Next.js transforma o JSX). Nos testes de
  // renderização (`render.test.tsx`), o Oxc do Vite transforma com o runtime automático.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
  },
});
