/**
 * The presets' names and titles alone, data with no colour maths: what a
 * menu needs without evaluating every preset (`presets.ts` builds them).
 */

/** Each preset's name, as a menu shows it. */
export const presetTitles = {
  workbench: "Workbench",
  pro: "Pro",
  glyph: "Glyph",
  quince: "Quince",
  fieldGuide: "Field guide",
  liquid: "Liquid",
  contrast: "High contrast",
  hardware: "Hardware",
  blueprint: "Blueprint",
  arcade: "Arcade",
  dusk: "Dusk",
  amarila: "Amarila",
  oneDark: "One Dark",
  dracula: "Dracula",
  github: "GitHub",
  nightOwl: "Night Owl",
  tokyoNight: "Tokyo Night",
  catppuccin: "Catppuccin",
  ayu: "Ayu",
  nord: "Nord",
  gruvbox: "Gruvbox",
  solarized: "Solarized",
  rider: "Rider",
  zed: "Zed",
} as const;

export type PresetName = keyof typeof presetTitles;
