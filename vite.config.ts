/**
 * The public repository's checks: format, lint with types, and the two packages' tests. A
 * package's own `vite.config.ts` is its published build (`vp pack`).
 */
import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    include: ["packages/*/tests/**/*.test.ts"],
  },
  lint: {
    plugins: ["typescript", "import", "unicorn", "oxc"],
    categories: { correctness: "error" },
    env: { es2024: true },
    ignorePatterns: ["**/node_modules/**", "**/dist/**"],
    rules: {
      "typescript/no-unused-vars": "warn",
      "prefer-const": "error",
      "typescript/no-explicit-any": "error",
      "typescript/ban-ts-comment": "error",
      "typescript/no-unused-expressions": "error",
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
    },
    options: { typeAware: true, typeCheck: true },
  },
});
