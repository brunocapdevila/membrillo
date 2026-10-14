import { style } from "@vanilla-extract/css";
import "membrillo-design/base";
import {
  concentric,
  createDesignSystem,
  createGlobalDesignSystem,
  radiusScope,
  vars,
} from "membrillo-design/theme";

// The stock design system on the page, and one built from three overrides.
createGlobalDesignSystem();

export const quince = createDesignSystem(
  {
    seeds: { accentHue: 50, neutralHue: 70 },
    font: { family: { ui: vars.font.family.mono } },
  },
  "quince",
);

export const page = style({
  display: "grid",
  gap: vars.space["8"],
  padding: vars.space["8"],
  maxWidth: 1100,
  margin: "0 auto",
  background: vars.color.surface["0"],
  color: vars.color.fg,
  fontFamily: vars.font.family.ui,
});

export const toolbar = style({
  display: "flex",
  flexWrap: "wrap",
  gap: vars.space["4"],
  alignItems: "center",
  position: "sticky",
  top: 0,
  zIndex: vars.zIndex.raised,
  padding: vars.space["2"],
  background: vars.color.surface["1"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.low,
});

export const choice = style({ display: "flex", gap: vars.space["1"], alignItems: "center" });

/**
 * Text on one centred line, the height a minimum: a denser control is
 * shorter, but never shorter than its text.
 */
export const option = style({
  display: "inline-flex",
  alignItems: "center",
  boxSizing: "border-box",
  minHeight: vars.size.control.sm,
  paddingBlock: 0,
  paddingInline: vars.space["2"],
  font: "inherit",
  lineHeight: 1,
  color: vars.color.fg,
  background: vars.color.surface["2"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  cursor: "pointer",
  selectors: {
    "&[aria-pressed=true]": {
      background: vars.color.intent.accent.solid,
      borderColor: vars.color.intent.accent.solid,
      color: vars.color.intent.accent.onSolid,
    },
  },
});

export const heading = style({
  margin: `0 0 ${vars.space["3"]}`,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
});

export const muted = style({ color: vars.color.fgMuted, fontSize: vars.font.size.sm });

export const rampRow = style({
  display: "grid",
  gridTemplateColumns: "6rem repeat(11, 1fr)",
  gap: 2,
  alignItems: "center",
});

export const swatch = style({ height: vars.size.control.md, borderRadius: vars.radius.sm });

export const row = style({ display: "flex", flexWrap: "wrap", gap: vars.space["4"] });

export const intentChip = style({
  display: "grid",
  gap: vars.space["1"],
  padding: vars.space["3"],
  minWidth: "9rem",
  borderRadius: vars.radius.md,
});

export const solid = style({
  padding: `${vars.space["1"]} ${vars.space["2"]}`,
  borderRadius: vars.radius.sm,
});

/** One level of nesting: the same inset on every side, so corners can stay concentric. */
/** The gap between two nesting levels: wide enough to read each tone. */
export const ringInset = vars.space["4"];

export const ring = style({ display: "grid", padding: ringInset });

export const outlined = style({ border: `${vars.border.thin} solid ${vars.color.border}` });

export const core = style({
  display: "grid",
  placeItems: "center",
  width: "9rem",
  height: "3.5rem",
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
});

export const card = style({
  display: "grid",
  placeItems: "center",
  width: "10rem",
  height: "6rem",
  background: vars.color.overlay,
  borderRadius: vars.radius.lg,
});

const outerPadding = vars.space["3"];

export const radiusOuter = style({
  padding: outerPadding,
  background: vars.color.surface["3"],
  borderRadius: "24px",
  vars: radiusScope("24px", outerPadding),
});

export const radiusInner = style([
  concentric,
  {
    display: "grid",
    placeItems: "center",
    width: "12rem",
    height: "6rem",
    background: vars.color.intent.accent.surface,
    border: `${vars.border.thin} solid ${vars.color.intent.accent.border}`,
  },
]);

export const radiusNaive = style([radiusInner, { borderRadius: "24px" }]);

export const spaceBar = style({
  height: vars.space["2"],
  background: vars.color.intent.accent.solid,
  borderRadius: vars.radius.sm,
});

export const spaceRow = style({
  display: "grid",
  gridTemplateColumns: "3rem 1fr",
  alignItems: "center",
  gap: vars.space["2"],
});
