import { config as base } from "@nativcode/eslint-config/base";

/** @type {import("eslint").Linter.Config[]} */
export default [...base, { ignores: ["coverage/**"] }];
