/**
 * The published build (`vp pack`, into `dist/`): every entry of `exports`, its styles compiled by
 * vanilla-extract into CSS beside it, in its cascade layer. In the workspace the exports stay the source.
 */
import { readdirSync } from "node:fs";
import { vanillaExtractPlugin } from "@vanilla-extract/rollup-plugin";
import { defineConfig } from "vite-plus";
import { packedCssLayers } from "./css-layers.ts";

const styles = Object.fromEntries(
  readdirSync(new URL("src/styles/", import.meta.url))
    .filter((file) => file.endsWith(".css.ts"))
    .map((file) => [`styles/${file.replace(/\.css\.ts$/, "")}`, `src/styles/${file}`]),
);

export default defineConfig({
  pack: {
    entry: {
      "theme/index": "src/theme/index.ts",
      "theme/stock": "src/theme/stock.css.ts",
      "theme/tokens": "src/theme/tokens.ts",
      "theme/palette": "src/theme/palette.ts",
      "theme/categories": "src/theme/categories.ts",
      "theme/contrast": "src/theme/contrast.ts",
      "styles/index": "src/styles/index.ts",
      "styles/focus": "src/styles/focus.ts",
      "styles/states": "src/styles/states.ts",
      ...styles,
      "presets/presets": "src/presets/presets.ts",
      "presets/themes": "src/presets/presets.css.ts",
      "presets/lazy": "src/presets/lazy.ts",
      "appearance/appearance": "src/appearance/appearance.ts",
      "appearance/head": "src/appearance/head.ts",
      native: "src/native.ts",
      vite: "src/vite.ts",
    },
    plugins: [vanillaExtractPlugin({ extract: false }), packedCssLayers()],
    dts: { generator: "tsgo" },
    exports: false,
  },
});
