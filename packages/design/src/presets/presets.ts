import type { DesignSystemInput } from "../theme/tokens.ts";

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

export const presets = { workbench, pro, glyph, quince };
export type PresetName = keyof typeof presets;
