/**
 * The showcase: every token of @membrillo/design and every component of @membrillo/ui, under any design
 * system, colour mode and density, with the design-system editor. `vp dev` here, or `vp run showcase` at the
 * root. GitHub Pages serves the build under the repository's name (`.github/workflows/pages.yml`).
 */
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import { cssLayers } from "@membrillo/design/css-layers";
import { exampleCode } from "./example-code.ts";

export default defineConfig({
  base: process.env.SHOWCASE_BASE ?? "/",
  // The components' pages show each example's code; the foundations' and the workbench's are
  // drawn by the showcase's own helpers, no code a reader would copy.
  plugins: [
    exampleCode(/[/\\]pages[/\\]components(-more)?\.tsx$/),
    react(),
    vanillaExtractPlugin(),
    cssLayers(),
  ],
});
