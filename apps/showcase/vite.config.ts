/**
 * The showcase: every token of @membrillo/design and every component of @membrillo/ui, under any design
 * system, colour mode and density, with the design-system editor. `vp dev` here, or `vp run showcase` at the
 * root. GitHub Pages serves the build under the repository's name (`.github/workflows/pages.yml`).
 */
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
  base: process.env.SHOWCASE_BASE ?? "/",
  plugins: [react(), vanillaExtractPlugin()],
});
