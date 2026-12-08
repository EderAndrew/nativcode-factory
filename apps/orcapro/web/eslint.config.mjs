import { config as base } from "@nativcode/eslint-config/base";
import reactHooks from "eslint-plugin-react-hooks";

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...base,
  reactHooks.configs.flat.recommended,
  {
    // Privacidade e segurança (spec "Privacidade e segurança", research §23): nada de dados do
    // orçamento no console e nenhum HTML montado a partir de texto do usuário.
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
            "Proibido no OrçaPro: texto do usuário ou do arquivo nunca vira HTML (research §23).",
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
