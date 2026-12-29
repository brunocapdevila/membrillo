/**
 * The workbench in real browsers (`vp run test:browser`): what only a layout shows (the explorer scrolled
 * under its bar, a chosen row revealed, keys owned by the focused widget) in headless Chromium, Firefox and
 * WebKit, or those `BROWSERS` names (`BROWSERS=chromium` for one). The models are tested in Node (`tests/`).
 * Compiled by the React Compiler, as the published build is (`vite.config.ts`): what it keeps between two
 * renders is what an app gets.
 */
import babel from "@rolldown/plugin-babel";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";
import { cssLayers } from "@membrillo/design/css-layers";

const known = ["chromium", "firefox", "webkit"] as const;
const named = process.env.BROWSERS?.split(",").map((name) => name.trim());
const browsers = named ? known.filter((name) => named.includes(name)) : [...known];

export default defineConfig({
  // react-aria draws every entry of a virtualized collection under test, unless told to be as in an app.
  define: { "process.env.VIRT_ON": "true" },
  plugins: [
    babel({ presets: [reactCompilerPreset()] }),
    react(),
    vanillaExtractPlugin(),
    cssLayers(),
  ],
  optimizeDeps: {
    include: ["@membrillo/design > @vanilla-extract/recipes/createRuntimeFn"],
  },
  test: {
    include: ["browser/**/*.test.{ts,tsx}"],
    setupFiles: ["./browser/workbench/theme.setup.css.ts"],
    browser: {
      enabled: true,
      headless: true,
      instances: (browsers.length ? browsers : ["chromium" as const]).map((browser) => ({
        browser,
        provider: playwright(),
      })),
    },
  },
});
