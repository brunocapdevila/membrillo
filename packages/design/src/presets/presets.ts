import { mix } from "../theme/contrast.ts";
import { lightDark } from "../theme/palette.ts";
import { elevations, layeredShadow } from "../theme/shadows.ts";
import type { DesignSystemInput } from "../theme/tokens.ts";
import { editorThemes, fromEditorTheme } from "./editor-themes.ts";
import type { PresetName } from "./names.ts";

/**
 * Ready-made design systems, each only what differs from stock. Inspired by
 * the tools named, not copies of them.
 */

/** Cool grey and tight corners, for code editors (after VS Code). */
export const workbench: DesignSystemInput = {
  seeds: {
    neutralHue: 250,
    neutralChroma: 0.008,
    accentHue: 250,
    accentChroma: 0.15,
    surfaceStep: 0.018,
  },
  radius: { sm: "2px", md: "3px", lg: "4px", xl: "6px" },
};

/** Blue-grey, dense and small, for scene editors (after Unity and Godot). */
export const pro: DesignSystemInput = {
  seeds: {
    neutralHue: 235,
    neutralChroma: 0.022,
    accentHue: 220,
    accentChroma: 0.14,
    surfaceStep: 0.02,
  },
  radius: { sm: "2px", md: "3px", lg: "5px", xl: "8px" },
  font: { size: { md: "0.75rem", lg: "0.875rem" } },
};

/** Monospace, square, flat: a terminal's grid of glyphs (after Orca). */
export const glyph: DesignSystemInput = {
  seeds: { neutralChroma: 0, accentHue: 185, accentChroma: 0.11, surfaceStep: 0.025 },
  radius: { sm: "0px", md: "0px", lg: "0px", xl: "0px", full: "0px" },
  shadow: { low: "none", medium: "none", high: "none", inset: "none" },
  font: {
    family: {
      ui: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
      prose: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    },
    letterSpacing: { wide: "0.08em" },
  },
};

/** Warm and round, for websites: quince, membrillo's namesake. */
export const quince: DesignSystemInput = {
  seeds: { neutralHue: 70, neutralChroma: 0.01, accentHue: 50, accentChroma: 0.16 },
  radius: { sm: "4px", md: "8px", lg: "12px", xl: "18px" },
  font: { family: { prose: 'Charter, "Iowan Old Style", Georgia, serif' } },
};

/**
 * Paper, ink and a teal accent, in both colour modes: the field guides' look
 * (`genome/docs`, `milundo-kit/docs`), worn by milundo's home and the pages
 * that open from it. In oklch, as membrillo's contrast checks read it.
 */
const paper = lightDark("oklch(0.964 0.010 93.6)", "oklch(0.237 0.019 213.6)");
const leaf = lightDark("oklch(0.996 0.007 97.3)", "oklch(0.272 0.021 206.4)");
const teal = lightDark("oklch(0.475 0.082 184.6)", "oklch(0.816 0.079 172.2)");
const wash = lightDark("oklch(0.937 0.017 162.7)", "oklch(0.345 0.033 174.7)");
export const fieldGuide: DesignSystemInput = {
  seeds: { neutralHue: 170, neutralChroma: 0.012, accentHue: 172, accentChroma: 0.1 },
  color: {
    // Raised: the leaf. Sunk (a panel's well, a hover, a pressed row): the paper a step
    // deeper each, still light enough for muted text at AA.
    surface: {
      "0": paper,
      "1": leaf,
      "2": leaf,
      "3": lightDark("oklch(0.948 0.012 110)", "oklch(0.300 0.021 206)"),
      "4": lightDark("oklch(0.937 0.012 130)", "oklch(0.328 0.021 200)"),
      "5": lightDark("oklch(0.926 0.012 150)", "oklch(0.356 0.021 195)"),
    },
    // A menu or a popover: above every surface, in both modes.
    overlay: lightDark("oklch(1 0 0)", "oklch(0.385 0.021 195)"),
    fg: lightDark("oklch(0.284 0.018 220.2)", "oklch(0.933 0.011 149.9)"),
    fgMuted: lightDark("oklch(0.509 0.020 214.5)", "oklch(0.774 0.021 172.6)"),
    fgSubtle: lightDark("oklch(0.581 0.020 214.5)", "oklch(0.698 0.025 172.5)"),
    border: lightDark("oklch(0.885 0.010 145.5)", "oklch(0.401 0.022 183.2)"),
    borderStrong: lightDark("oklch(0.817 0.015 155.5)", "oklch(0.476 0.024 181.0)"),
    focusRing: lightDark("oklch(0.469 0.114 252.8)", "oklch(0.813 0.069 249.3)"),
    intent: {
      accent: {
        text: teal,
        solid: teal,
        solidHover: lightDark("oklch(0.421 0.073 184.3)", "oklch(0.860 0.068 172.3)"),
        solidActive: lightDark("oklch(0.369 0.063 185.4)", "oklch(0.764 0.084 170.8)"),
        onSolid: lightDark("oklch(0.996 0.007 97.3)", "oklch(0.237 0.019 213.6)"),
        surface: wash,
        border: lightDark("oklch(0.847 0.033 167.0)", "oklch(0.473 0.050 169.4)"),
      },
      success: { text: teal, surface: wash },
      warning: {
        text: lightDark("oklch(0.486 0.093 70.6)", "oklch(0.829 0.082 77.8)"),
        surface: lightDark("oklch(0.934 0.030 83.6)", "oklch(0.325 0.026 81.4)"),
      },
      danger: {
        text: lightDark("oklch(0.495 0.142 30.4)", "oklch(0.748 0.119 28.5)"),
        surface: lightDark("oklch(0.930 0.022 31.8)", "oklch(0.299 0.039 29.5)"),
      },
    },
  },
  radius: { sm: "4px", md: "5px", lg: "8px", xl: "9px" },
  font: { size: { md: "1rem" }, lineHeight: { normal: "1.65" } },
};

/**
 * Frosted glass and round corners (after macOS): menus, popovers, dialogs and
 * toasts let what is behind them show through, blurred and saturated; controls
 * nearly capsules; a bright rim on every raised edge. The ramps are stock's,
 * cooler and a touch bluer.
 */
export const liquid: DesignSystemInput = {
  seeds: {
    neutralHue: 255,
    neutralChroma: 0.006,
    accentHue: 255,
    accentChroma: 0.19,
    surfaceStep: 0.018,
    glassOpacity: 0.7,
  },
  color: {
    edgeHighlight: lightDark("oklch(1 0 0 / 0.8)", "oklch(1 0 0 / 0.16)"),
    glassEdge: lightDark("oklch(1 0 0 / 0.65)", "oklch(1 0 0 / 0.16)"),
  },
  backdrop: { glass: "blur(30px) saturate(200%)" },
  radius: { sm: "6px", md: "10px", lg: "14px", xl: "22px" },
};

/**
 * As much contrast as a screen gives: black on white and white on black, a
 * 2px border on every control, no shadows, and a strong focus ring. For low
 * vision, glare and projectors.
 */
export const contrast: DesignSystemInput = {
  // `seeThroughOpacity`: nothing shows through what is read.
  seeds: {
    neutralChroma: 0,
    accentHue: 255,
    accentChroma: 0.2,
    surfaceStep: 0.012,
    seeThroughOpacity: 1,
  },
  color: {
    fg: lightDark("oklch(0 0 0)", "oklch(1 0 0)"),
    fgMuted: lightDark("oklch(0.3 0 0)", "oklch(0.86 0 0)"),
    fgSubtle: lightDark("oklch(0.4 0 0)", "oklch(0.78 0 0)"),
    border: lightDark("oklch(0.35 0 0)", "oklch(0.8 0 0)"),
    borderStrong: lightDark("oklch(0 0 0)", "oklch(1 0 0)"),
    // Tone alone does not part regions here: their lines stay.
    separator: lightDark("oklch(0.35 0 0)", "oklch(0.8 0 0)"),
    focusRing: lightDark("oklch(0.45 0.2 255)", "oklch(0.8 0.15 90)"),
  },
  border: { thin: "2px", thick: "3px" },
  icon: { stroke: "1.75px" },
  shadow: { low: "none", medium: "none", high: "none", inset: "none" },
  // A long list's rows (`extralight`) rise with the rest of the text.
  font: { weight: { extralight: "300", regular: "500", medium: "600" } },
};

/**
 * Warm grey panels and one hot orange: a synth's or a mixer's front panel,
 * small corners and heavier labels. For melidrome.
 */
export const hardware: DesignSystemInput = {
  seeds: {
    neutralHue: 60,
    neutralChroma: 0.008,
    accentHue: 45,
    accentChroma: 0.19,
    surfaceStep: 0.025,
  },
  radius: { sm: "2px", md: "3px", lg: "4px", xl: "6px" },
  font: { weight: { extralight: "300", regular: "500" }, letterSpacing: { wide: "0.06em" } },
};

/**
 * Deep blue paper and pale cyan lines, monospace labels, square corners: a
 * drawing office's blueprint, and in light mode the pale print of one. For
 * grids, lattices and plans.
 */
export const blueprint: DesignSystemInput = {
  seeds: {
    neutralHue: 250,
    neutralChroma: 0.05,
    accentHue: 205,
    accentChroma: 0.12,
    surfaceStep: 0.025,
  },
  radius: { sm: "0px", md: "1px", lg: "2px", xl: "3px" },
  font: {
    family: {
      ui: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
      mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    },
  },
};

/**
 * Near-black violet, saturated magenta and cyan, round corners, and what is
 * raised glowing instead of casting a shadow: a game's menus and HUD. The glow
 * is the dark mode's; in light mode, a glow is a haze, so what is raised casts
 * stock's shadows there.
 */
const glowing = (level: keyof typeof elevations, blur: number, alpha: number) =>
  [
    "inset 0 1px 0 0 oklch(1 0 0 / 0.08)",
    layeredShadow(lightDark("oklch(0.3 0.02 290)", "transparent"), elevations[level]),
    `0 0 ${blur}px 0 ${lightDark("transparent", `oklch(0.68 0.25 320 / ${alpha})`)}`,
  ].join(", ");
export const arcade: DesignSystemInput = {
  seeds: {
    neutralHue: 290,
    neutralChroma: 0.035,
    accentHue: 320,
    accentChroma: 0.25,
    infoHue: 200,
    intentChroma: 0.2,
    surfaceStep: 0.028,
  },
  color: { focusRing: lightDark("oklch(0.55 0.15 200)", "oklch(0.85 0.14 200)") },
  radius: { sm: "6px", md: "8px", lg: "12px", xl: "16px" },
  shadow: {
    low: glowing("low", 6, 0.25),
    medium: glowing("medium", 16, 0.35),
    high: glowing("high", 36, 0.4),
  },
  font: { weight: { semibold: "700" }, letterSpacing: { wide: "0.08em" } },
};

/**
 * Cream and sepia by day, plum-brown by night, a dusty rose accent: softer
 * contrast (still AA throughout) for long sessions and late hours.
 */
export const dusk: DesignSystemInput = {
  seeds: {
    neutralHue: 45,
    neutralChroma: 0.022,
    accentHue: 15,
    accentChroma: 0.11,
    intentChroma: 0.12,
    surfaceStep: 0.02,
  },
  radius: { sm: "4px", md: "6px", lg: "10px", xl: "14px" },
  font: { family: { prose: 'Charter, "Iowan Old Style", Georgia, serif' } },
};

/**
 * Sunny cream paper and deep blue ink by day, a blue night by night, and one yellow: the
 * highlight behind blue text in light mode, the accent itself in dark, over a dusky violet where
 * something is selected. The status colours are roof-tile red, sun orange, leaf green and sky
 * blue, each one's quiet surface mixed from the paper or the night it lies on.
 */
const nightInk = "oklch(0.208 0.072 271.7)";
const doorBlue = "oklch(0.448 0.134 264.9)";
const lampYellow = "oklch(0.892 0.135 89.3)";
const daySheet = "oklch(0.976 0.024 90)";
const nightSheet = "oklch(0.240 0.078 271.9)";
const sunken = lightDark("oklch(0.955 0.038 91)", nightInk);
const sheet = lightDark(daySheet, nightSheet);
const lifted = lightDark("oklch(0.987 0.015 90)", "oklch(0.275 0.085 272.1)");
/** A status colour laid thin on the sheet, day and night: its quiet surface and that one's edge. */
const washOf = (pigment: string) => ({
  surface: lightDark(mix(daySheet, pigment, 0.16), mix(nightSheet, pigment, 0.24)),
  border: lightDark(mix(daySheet, pigment, 0.4), mix(nightSheet, pigment, 0.5)),
});
/** Hovered, pressed and held: a warm brown over the paper (blue ink over cream is a grey). */
const stateOf = (share: number) =>
  `color-mix(in oklch, ${lightDark("oklch(0.480 0.100 78)", "oklch(0.822 0.047 275.9)")} ${share}%, transparent)`;
export const amarila: DesignSystemInput = {
  seeds: {
    neutralHue: 272,
    neutralChroma: 0.04,
    accentHue: 89,
    accentChroma: 0.15,
    dangerHue: 30,
    warningHue: 60,
    successHue: 146,
    infoHue: 238,
  },
  color: {
    surface: {
      "0": sunken,
      "1": sheet,
      "2": lifted,
      "3": lightDark("oklch(0.964 0.031 90.5)", "oklch(0.300 0.085 272.1)"),
      "4": lightDark("oklch(0.951 0.038 91)", "oklch(0.325 0.085 272.1)"),
      "5": lightDark("oklch(0.938 0.044 91)", "oklch(0.350 0.085 272.1)"),
    },
    role: {
      canvas: lightDark("oklch(0.930 0.048 91)", "oklch(0.172 0.056 271.8)"),
      well: sunken,
      panel: sheet,
      raised: lifted,
    },
    state: { hover: stateOf(10), pressed: stateOf(17), held: stateOf(24) },
    overlay: lightDark("oklch(0.993 0.012 90)", "oklch(0.375 0.085 272.1)"),
    fg: lightDark("oklch(0.292 0.086 270.4)", "oklch(0.957 0.028 86.6)"),
    fgMuted: lightDark("oklch(0.440 0.070 273.2)", "oklch(0.840 0.047 275.9)"),
    fgSubtle: lightDark("oklch(0.490 0.065 273.2)", "oklch(0.785 0.050 275.9)"),
    border: lightDark("oklch(0.880 0.050 89)", "oklch(0.375 0.080 272.1)"),
    borderStrong: lightDark("oklch(0.790 0.065 87)", "oklch(0.460 0.080 272.1)"),
    focusRing: lightDark("oklch(0.585 0.127 251.2)", lampYellow),
    intent: {
      accent: {
        text: lightDark(doorBlue, lampYellow),
        solid: lightDark(doorBlue, lampYellow),
        solidHover: lightDark("oklch(0.408 0.130 265.5)", "oklch(0.925 0.105 90)"),
        solidActive: lightDark("oklch(0.368 0.122 266.5)", "oklch(0.833 0.153 89.1)"),
        onSolid: lightDark("oklch(0.989 0.013 86.8)", nightInk),
        surface: lightDark("oklch(0.890 0.135 90)", "oklch(0.390 0.110 303)"),
        border: lightDark("oklch(0.800 0.150 86)", "oklch(0.560 0.120 303)"),
      },
      danger: washOf("oklch(0.602 0.186 33.2)"),
      warning: washOf("oklch(0.754 0.165 62.8)"),
      success: washOf("oklch(0.637 0.155 146)"),
      info: washOf("oklch(0.660 0.130 238)"),
    },
  },
  radius: { sm: "4px", md: "8px", lg: "12px", xl: "18px" },
};

/** Editor themes' palettes, by name, under membrillo's contrast rules: see `editor-themes.ts`. */
export const oneDark: DesignSystemInput = fromEditorTheme(editorThemes.oneDark);
export const dracula: DesignSystemInput = fromEditorTheme(editorThemes.dracula);
export const github: DesignSystemInput = fromEditorTheme(editorThemes.github);
export const nightOwl: DesignSystemInput = fromEditorTheme(editorThemes.nightOwl);
export const tokyoNight: DesignSystemInput = fromEditorTheme(editorThemes.tokyoNight);
export const catppuccin: DesignSystemInput = fromEditorTheme(editorThemes.catppuccin);
export const ayu: DesignSystemInput = fromEditorTheme(editorThemes.ayu);
export const nord: DesignSystemInput = fromEditorTheme(editorThemes.nord);
export const gruvbox: DesignSystemInput = fromEditorTheme(editorThemes.gruvbox);
export const solarized: DesignSystemInput = fromEditorTheme(editorThemes.solarized);
export const rider: DesignSystemInput = fromEditorTheme(editorThemes.rider);
export const zed: DesignSystemInput = fromEditorTheme(editorThemes.zed);

export const presets: Record<PresetName, DesignSystemInput> = {
  workbench,
  pro,
  glyph,
  quince,
  fieldGuide,
  liquid,
  contrast,
  hardware,
  blueprint,
  arcade,
  dusk,
  amarila,
  oneDark,
  dracula,
  github,
  nightOwl,
  tokyoNight,
  catppuccin,
  ayu,
  nord,
  gruvbox,
  solarized,
  rider,
  zed,
};
export { presetTitles, type PresetName } from "./names.ts";
