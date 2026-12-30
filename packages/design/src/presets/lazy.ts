import { createThemeLoader, type ThemeLoaders } from "./loader.ts";
import type { PresetName } from "./presets.ts";

/** Each preset's stylesheet, imported only when asked for: a bundler splits each into a chunk. */
const loaders: ThemeLoaders<PresetName> = {
  workbench: () => import("./themes/workbench.css.ts"),
  pro: () => import("./themes/pro.css.ts"),
  glyph: () => import("./themes/glyph.css.ts"),
  quince: () => import("./themes/quince.css.ts"),
  fieldGuide: () => import("./themes/field-guide.css.ts"),
  liquid: () => import("./themes/liquid.css.ts"),
  contrast: () => import("./themes/contrast.css.ts"),
  hardware: () => import("./themes/hardware.css.ts"),
  blueprint: () => import("./themes/blueprint.css.ts"),
  arcade: () => import("./themes/arcade.css.ts"),
  dusk: () => import("./themes/dusk.css.ts"),
  amarila: () => import("./themes/amarila.css.ts"),
  oneDark: () => import("./themes/one-dark.css.ts"),
  dracula: () => import("./themes/dracula.css.ts"),
  github: () => import("./themes/github.css.ts"),
  nightOwl: () => import("./themes/night-owl.css.ts"),
  tokyoNight: () => import("./themes/tokyo-night.css.ts"),
  catppuccin: () => import("./themes/catppuccin.css.ts"),
  ayu: () => import("./themes/ayu.css.ts"),
  nord: () => import("./themes/nord.css.ts"),
  gruvbox: () => import("./themes/gruvbox.css.ts"),
  solarized: () => import("./themes/solarized.css.ts"),
  rider: () => import("./themes/rider.css.ts"),
  zed: () => import("./themes/zed.css.ts"),
};

const themes = createThemeLoader(loaders);

/** The presets' names, in their order. */
export const presetNames = themes.names;
/** Loads a preset's stylesheet once; resolves to its theme class. */
export const loadPresetTheme = themes.load;
/**
 * Puts a preset on `root` (or takes every preset off, for stock) once its
 * stylesheet is in; the last call on a root wins. The theme before stays
 * until then, so nothing flashes unstyled.
 */
export const applyPresetTheme = themes.apply;
