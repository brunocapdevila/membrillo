import { createVar, fallbackVar, styleVariants } from "@vanilla-extract/css";
import { densityScale, vars } from "./contract.css.ts";

/**
 * Colour mode of a subtree: every colour token is a `light-dark()`, so the mode
 * is only `color-scheme`, and modes nest (a dark panel in a light page).
 */
export const colorMode = styleVariants({
  system: { colorScheme: "light dark" },
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
});

/** Density of a subtree: scales spacing and control sizes, never type or radius. */
export const density = styleVariants({
  compact: { vars: { [densityScale]: "0.8" } },
  regular: { vars: { [densityScale]: "1" } },
  comfortable: { vars: { [densityScale]: "1.25" } },
});

const gap = createVar();
const radius = createVar();
const canvas = createVar();
const rule = createVar();

/**
 * Structure of a subtree: how an app's panels meet. Lines: edge to edge, a line between them.
 * Tiles: rounded tiles apart on a deeper canvas, the bars around them on that canvas, no lines.
 */
export const structure = styleVariants({
  lines: {},
  tiles: {
    vars: {
      [gap]: vars.space["1"],
      [radius]: vars.radius.lg,
      [canvas]: `light-dark(color-mix(in oklch, ${vars.color.surface["0"]}, black 8%), color-mix(in oklch, ${vars.color.surface["0"]}, black 38%))`,
      [rule]: "transparent",
    },
  },
});

/**
 * What a structure says, for an app's shell to draw with; lines when none is set. `gap` between
 * panels (`inset` around them), `radius` a panel's corners, `between` what shows in a gap,
 * `ground` under the panels, `bar` a bar's background around them, `rule` a bar's or a header's line.
 */
export const structureVars = {
  gap: fallbackVar(gap, vars.border.thin),
  inset: fallbackVar(gap, "0px"),
  radius: fallbackVar(radius, "0px"),
  between: fallbackVar(canvas, vars.color.separator),
  ground: fallbackVar(canvas, vars.color.surface["0"]),
  bar: fallbackVar(canvas, vars.color.surface["1"]),
  rule: fallbackVar(rule, vars.color.separator),
  /** A side bar's edge: a firmer line than a bar's rule, between lines. */
  edge: fallbackVar(rule, vars.color.border),
};
