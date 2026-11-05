import { fromHex, luminance, mix, readableOn } from "../theme/contrast.ts";
import { lightDark } from "../theme/palette.ts";
import type { DesignSystemInput } from "../theme/tokens.ts";

/**
 * Ten of the most installed code-editor colour themes whose palettes are open
 * source (MIT), each with the light variant its authors made (Nord's from its
 * own Snow Storm), JetBrains Rider's and Zed's. Their colours, by their names; membrillo's rules on top:
 * text a theme sets too faint for its surfaces is moved in lightness only
 * (hue and chroma kept) until it reads, and the surfaces between the editor's
 * and its widgets' are blends of its own background and text.
 */

/** One mode of an editor theme, as `#rrggbb`. */
export interface EditorPalette {
  /** The editor's background. */
  background: string;
  /** The side bar's, around the editor. */
  sideBar: string;
  foreground: string;
  /** Comments and secondary text. */
  muted: string;
  border: string;
  accent: string;
}

export interface EditorTheme {
  light: EditorPalette;
  dark: EditorPalette;
  /** Hues of the status colours, as the dark variant draws them. */
  danger: string;
  warning: string;
  success: string;
  info: string;
}

const hueOf = (hex: string) => Number(/oklch\([\d.]+ [\d.]+ ([\d.]+)/.exec(fromHex(hex))![1]);
const chromaOf = (hex: string) => Number(/oklch\([\d.]+ ([\d.]+)/.exec(fromHex(hex))![1]);

/** One mode's colour tokens: surfaces, overlay, text and borders. */
function modeOf(palette: EditorPalette, dark: boolean) {
  const background = fromHex(palette.background);
  const foreground = fromHex(palette.foreground);
  // A light theme's white background, a step off white, so a menu (white) still stands above it.
  const offWhite = (color: string) =>
    luminance(color) > 0.95 ? mix(color, foreground, 0.02) : color;
  const surfaces = [
    offWhite(fromHex(palette.sideBar)),
    offWhite(background),
    ...[1, 2, 3, 4].map((step) => mix(background, foreground, 0.03 * step)),
  ];
  const overlay = dark ? mix(background, foreground, 0.14) : "oklch(1 0 0)";
  const under = [...surfaces, overlay];
  const muted = readableOn(fromHex(palette.muted), under, 4.5);
  const border = fromHex(palette.border);
  return {
    surfaces,
    overlay,
    fg: readableOn(foreground, under, 7),
    fgMuted: muted,
    fgSubtle: readableOn(mix(muted, background, 0.25), under, 3),
    border,
    borderStrong: mix(border, foreground, 0.3),
    focusRing: fromHex(palette.accent),
  };
}

/** A design system from an editor theme's palettes. */
export function fromEditorTheme(theme: EditorTheme): DesignSystemInput {
  const light = modeOf(theme.light, false);
  const dark = modeOf(theme.dark, true);
  const both = (key: Exclude<keyof typeof light, "surfaces">) => lightDark(light[key], dark[key]);
  const surface = Object.fromEntries(
    light.surfaces.map((color, level) => [String(level), lightDark(color, dark.surfaces[level]!)]),
  );
  return {
    seeds: {
      neutralHue: hueOf(theme.dark.background),
      neutralChroma: Math.min(chromaOf(theme.dark.background), 0.04),
      accentHue: hueOf(theme.dark.accent),
      accentChroma: Math.min(chromaOf(theme.dark.accent), 0.2),
      dangerHue: hueOf(theme.danger),
      warningHue: hueOf(theme.warning),
      successHue: hueOf(theme.success),
      infoHue: hueOf(theme.info),
    },
    color: {
      surface,
      overlay: both("overlay"),
      fg: both("fg"),
      fgMuted: both("fgMuted"),
      fgSubtle: both("fgSubtle"),
      border: both("border"),
      borderStrong: both("borderStrong"),
      focusRing: both("focusRing"),
    },
  };
}

/** One Dark Pro (after Atom's One Dark), with Atom's One Light. */
export const oneDarkTheme: EditorTheme = {
  dark: {
    background: "#282c34",
    sideBar: "#21252b",
    foreground: "#abb2bf",
    muted: "#7f848e",
    border: "#181a1f",
    accent: "#61afef",
  },
  light: {
    background: "#fafafa",
    sideBar: "#eaeaeb",
    foreground: "#383a42",
    muted: "#696c77",
    border: "#dbdbdc",
    accent: "#4078f2",
  },
  danger: "#e06c75",
  warning: "#e5c07b",
  success: "#98c379",
  info: "#56b6c2",
};

/** Dracula, with Alucard, its light variant. */
export const draculaTheme: EditorTheme = {
  dark: {
    background: "#282a36",
    sideBar: "#21222c",
    foreground: "#f8f8f2",
    muted: "#6272a4",
    border: "#191a21",
    accent: "#bd93f9",
  },
  light: {
    background: "#fffbeb",
    sideBar: "#f5efd9",
    foreground: "#1f1f1f",
    muted: "#6c664b",
    border: "#cfcfde",
    accent: "#644ac9",
  },
  danger: "#ff5555",
  warning: "#ffb86c",
  success: "#50fa7b",
  info: "#8be9fd",
};

/** GitHub's dark and light themes (Primer). */
export const githubTheme: EditorTheme = {
  dark: {
    background: "#0d1117",
    sideBar: "#010409",
    foreground: "#e6edf3",
    muted: "#7d8590",
    border: "#30363d",
    accent: "#2f81f7",
  },
  light: {
    background: "#ffffff",
    sideBar: "#f6f8fa",
    foreground: "#1f2328",
    muted: "#656d76",
    border: "#d0d7de",
    accent: "#0969da",
  },
  danger: "#f85149",
  warning: "#d29922",
  success: "#3fb950",
  info: "#58a6ff",
};

/** Night Owl, with Light Owl. */
export const nightOwlTheme: EditorTheme = {
  dark: {
    background: "#011627",
    sideBar: "#010e1a",
    foreground: "#d6deeb",
    muted: "#637777",
    border: "#122d42",
    accent: "#82aaff",
  },
  light: {
    background: "#fbfbfb",
    sideBar: "#f0f0f0",
    foreground: "#403f53",
    muted: "#90a7b2",
    border: "#d9d9d9",
    accent: "#4876d6",
  },
  danger: "#ef5350",
  warning: "#ecc48d",
  success: "#addb67",
  info: "#7fdbca",
};

/** Tokyo Night, with Tokyo Night Day. */
export const tokyoNightTheme: EditorTheme = {
  dark: {
    background: "#1a1b26",
    sideBar: "#16161e",
    foreground: "#a9b1d6",
    muted: "#565f89",
    border: "#101014",
    accent: "#7aa2f7",
  },
  light: {
    background: "#e1e2e7",
    sideBar: "#d0d5e3",
    foreground: "#3760bf",
    muted: "#848cb5",
    border: "#c4c8da",
    accent: "#2e7de9",
  },
  danger: "#f7768e",
  warning: "#e0af68",
  success: "#9ece6a",
  info: "#7dcfff",
};

/** Catppuccin: Mocha, with Latte. */
export const catppuccinTheme: EditorTheme = {
  dark: {
    background: "#1e1e2e",
    sideBar: "#181825",
    foreground: "#cdd6f4",
    muted: "#a6adc8",
    border: "#313244",
    accent: "#cba6f7",
  },
  light: {
    background: "#eff1f5",
    sideBar: "#e6e9ef",
    foreground: "#4c4f69",
    muted: "#6c6f85",
    border: "#ccd0da",
    accent: "#8839ef",
  },
  danger: "#f38ba8",
  warning: "#f9e2af",
  success: "#a6e3a1",
  info: "#89dceb",
};

/** Ayu: Dark, with Light. */
export const ayuTheme: EditorTheme = {
  dark: {
    background: "#0d1017",
    sideBar: "#0b0e14",
    foreground: "#bfbdb6",
    muted: "#565b66",
    border: "#1b1f29",
    accent: "#e6b450",
  },
  light: {
    background: "#fcfcfc",
    sideBar: "#f8f9fa",
    foreground: "#5c6166",
    muted: "#8a9199",
    border: "#e7eaed",
    accent: "#ffaa33",
  },
  danger: "#d95757",
  warning: "#ffb454",
  success: "#aad94c",
  info: "#59c2ff",
};

/** Nord: Polar Night, and its Snow Storm for light. */
export const nordTheme: EditorTheme = {
  dark: {
    background: "#2e3440",
    sideBar: "#2b303b",
    foreground: "#d8dee9",
    muted: "#616e88",
    border: "#3b4252",
    accent: "#88c0d0",
  },
  light: {
    background: "#eceff4",
    sideBar: "#e5e9f0",
    foreground: "#2e3440",
    muted: "#4c566a",
    border: "#d8dee9",
    accent: "#5e81ac",
  },
  danger: "#bf616a",
  warning: "#ebcb8b",
  success: "#a3be8c",
  info: "#81a1c1",
};

/** Gruvbox: dark and light, medium contrast. */
export const gruvboxTheme: EditorTheme = {
  dark: {
    background: "#282828",
    sideBar: "#1d2021",
    foreground: "#ebdbb2",
    muted: "#a89984",
    border: "#3c3836",
    accent: "#d79921",
  },
  light: {
    background: "#fbf1c7",
    sideBar: "#f2e5bc",
    foreground: "#3c3836",
    muted: "#7c6f64",
    border: "#ebdbb2",
    accent: "#b57614",
  },
  danger: "#fb4934",
  warning: "#fabd2f",
  success: "#b8bb26",
  info: "#83a598",
};

/** Solarized: dark and light. */
export const solarizedTheme: EditorTheme = {
  dark: {
    background: "#002b36",
    sideBar: "#00212b",
    foreground: "#839496",
    muted: "#586e75",
    border: "#073642",
    accent: "#268bd2",
  },
  light: {
    background: "#fdf6e3",
    sideBar: "#eee8d5",
    foreground: "#657b83",
    muted: "#93a1a1",
    border: "#ddd6c1",
    accent: "#268bd2",
  },
  danger: "#dc322f",
  warning: "#b58900",
  success: "#859900",
  info: "#2aa198",
};

/** JetBrains Rider: the New UI's chrome round the Rider Dark and Rider Light schemes (Apache 2.0). */
export const riderTheme: EditorTheme = {
  dark: {
    background: "#262626",
    sideBar: "#2b2d30",
    foreground: "#bdbdbd",
    muted: "#787878",
    border: "#393b40",
    accent: "#3574f0",
  },
  light: {
    background: "#ffffff",
    sideBar: "#f7f8fa",
    foreground: "#000000",
    muted: "#818594",
    border: "#ebecf0",
    accent: "#3574f0",
  },
  danger: "#f75464",
  warning: "#f2c55c",
  success: "#5fb865",
  info: "#56a8f5",
};

/** Zed's own One Dark and One Light (after Atom's One, MIT). */
export const zedTheme: EditorTheme = {
  dark: {
    background: "#282c33",
    sideBar: "#2f343e",
    foreground: "#dce0e5",
    muted: "#a9afbc",
    border: "#464b57",
    accent: "#74ade8",
  },
  light: {
    background: "#fafafa",
    sideBar: "#ebebec",
    foreground: "#242529",
    muted: "#58585a",
    border: "#c9c9ca",
    accent: "#5c78e2",
  },
  danger: "#d07277",
  warning: "#dec184",
  success: "#a1c181",
  info: "#74ade8",
};

export const editorThemes = {
  oneDark: oneDarkTheme,
  dracula: draculaTheme,
  github: githubTheme,
  nightOwl: nightOwlTheme,
  tokyoNight: tokyoNightTheme,
  catppuccin: catppuccinTheme,
  ayu: ayuTheme,
  nord: nordTheme,
  gruvbox: gruvboxTheme,
  solarized: solarizedTheme,
  rider: riderTheme,
  zed: zedTheme,
};
