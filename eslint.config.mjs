import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 视觉自检用的临时脚本（CommonJS，不参与产品构建）
    "scripts/_fix-*.cjs",
    "scripts/check-*.cjs",
    "scripts/measure-*.cjs",
    "scripts/shot*.cjs",
    "scripts/split-ref.cjs",
  ]),
]);

export default eslintConfig;
