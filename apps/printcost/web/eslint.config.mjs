import { config as base } from "@nativcode/eslint-config/base";
import reactHooks from "eslint-plugin-react-hooks";

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...base,
  reactHooks.configs.flat.recommended,
  {
    // Privacidade e segurança (research §22): nenhum valor digitado no console e nenhum
    // HTML montado a partir de texto do usuário ou do armazenamento local.
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          presets: ["@babel/preset-typescript"],
          // O parser do preset compartilhado não lê JSX; o plugin de sintaxe do próprio
          // @babel/parser resolve sem dependência nova.
          parserOpts: { plugins: ["jsx"] },
        },
      },
    },
    rules: {
      // As regras de JS não entendem tipos (import de tipo parece "não usado", global do
      // DOM parece "indefinido"); o `tsc` estrito do typecheck cobre os dois casos.
      "no-undef": "off",
      "no-unused-vars": "off",
      "no-console": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            "Proibido no PrintCost: texto do usuário nunca vira HTML (research §22; exceção só para o script de tema, ADR 0011).",
        },
      ],
    },
  },
  {
    ignores: [
      ".next/**",
      "out/**",
      "next-env.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
];
