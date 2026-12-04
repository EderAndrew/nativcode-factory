import { config as base } from "@nativcode/eslint-config/base";

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...base,
  { ignores: ["coverage/**"] },
  // Ferramenta de linha de comando em Node (o preset base não declara globais de ambiente).
  { files: ["src/**/*.mjs"], languageOptions: { globals: { console: "readonly", process: "readonly" } } },
];
