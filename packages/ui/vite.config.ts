/**
 * The published build (`vp pack`, into `dist/`): the components and the workbench (`@membrillo/ui/workbench`); @membrillo/design, React and React Aria stay
 * imports. No styles of its own: every look is a recipe of @membrillo/design's, so the theme's variables are
 * the ones design's stylesheets set (a `.css.ts` here would compile a second copy of the theme contract, its
 * variables under names no theme sets: `check:membrillo:packed` fails it). In the workspace the exports stay
 * the source.
 */
import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: {
      index: "src/index.ts",
      workbench: "src/workbench/index.ts",
      "workbench/explorer": "src/workbench/explorer.ts",
      "workbench/explorer-model": "src/workbench/explorer-model.ts",
      "workbench/panel-frame": "src/workbench/panel-frame.tsx",
    },
    dts: { generator: "tsgo" },
    exports: false,
  },
});
