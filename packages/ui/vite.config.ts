/**
 * The published build (`vp pack`, into `dist/`): the components and the workbench (`@membrillo/ui/workbench`); @membrillo/design, React and React Aria stay
 * imports. No styles of its own: every look is a recipe of @membrillo/design's, so the theme's variables are
 * the ones design's stylesheets set (a `.css.ts` here would compile a second copy of the theme contract, its
 * variables under names no theme sets: `check:membrillo:packed` fails it). In the workspace the exports stay
 * the source.
 *
 * Built with the React Compiler, as the apps build their own code: an app's compiler leaves `node_modules`
 * alone, so a component published uncompiled would never be memoized (the dock, the explorer's rows, the
 * menus redrawn with every parent). The output imports `react/compiler-runtime`, part of React 19.
 */
import babel from "@rolldown/plugin-babel";
import { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    plugins: [babel({ presets: [reactCompilerPreset()] })],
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
