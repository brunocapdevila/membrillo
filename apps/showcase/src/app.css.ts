import { globalStyle, style } from "@vanilla-extract/css";
import "@membrillo/design/base";
import {
  buttonFill,
  concentric,
  createGlobalDesignSystem,
  radiusScope,
  vars,
} from "@membrillo/design/theme";

// The stock design system on the page; the theme editor overrides it inline.
createGlobalDesignSystem();

const line = `${vars.border.thin} solid ${vars.color.border}`;
const headerHeight = "3.25rem";

globalStyle("html, body", {
  margin: 0,
  background: vars.color.surface["0"],
  color: vars.color.fg,
  fontFamily: vars.font.family.ui,
});

/* The frame: a header, then the sidebar, the page and the theme editor side by side. */

export const header = style({
  position: "sticky",
  top: 0,
  zIndex: vars.zIndex.raised,
  display: "flex",
  alignItems: "center",
  gap: vars.space["4"],
  height: headerHeight,
  boxSizing: "border-box",
  paddingInline: vars.space["4"],
  background: vars.color.surface["1"],
  borderBottom: line,
});

export const brand = style({
  display: "flex",
  alignItems: "baseline",
  gap: vars.space["2"],
  color: vars.color.fg,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
});

export const version = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.regular,
});

export const headerControls = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["3"],
  marginInlineStart: "auto",
});

export const themePicker = style({ width: "11rem" });

export const frame = style({
  display: "grid",
  gridTemplateColumns: "15rem minmax(0, 1fr)",
  selectors: {
    "&[data-editing]": { gridTemplateColumns: "15rem minmax(0, 1fr) 20rem" },
  },
  "@media": {
    "(max-width: 56rem)": { gridTemplateColumns: "minmax(0, 1fr)" },
  },
});

const sticky = {
  position: "sticky",
  top: headerHeight,
  alignSelf: "start",
  height: `calc(100vh - ${headerHeight})`,
  overflowY: "auto",
  boxSizing: "border-box",
} as const;

export const sidebar = style({
  ...sticky,
  padding: vars.space["3"],
  borderInlineEnd: line,
  "@media": { "(max-width: 56rem)": { display: "none" } },
});

export const editorPane = style({
  ...sticky,
  padding: vars.space["4"],
  background: vars.color.surface["1"],
  borderInlineStart: line,
  "@media": { "(max-width: 56rem)": { position: "static", height: "auto" } },
});

export const main = style({
  minWidth: 0,
  padding: `${vars.space["10"]} ${vars.space["8"]} ${vars.space["16"]}`,
});

export const content = style({
  display: "grid",
  gap: vars.space["12"],
  maxWidth: "58rem",
  margin: "0 auto",
});

/* A page: its title and lead, then its examples. */

export const pageHead = style({ display: "grid", gap: vars.space["3"] });

export const title = style({
  margin: 0,
  fontSize: vars.font.size["3xl"],
  fontWeight: vars.font.weight.semibold,
  letterSpacing: "-0.01em",
});

export const lead = style({
  margin: 0,
  maxWidth: "42rem",
  color: vars.color.fgMuted,
  fontSize: vars.font.size.lg,
  lineHeight: 1.55,
});

export const example = style({ display: "grid", gap: vars.space["3"] });

/** An example's code: Shiki's two themes as variables, the page's colour mode choosing. */
export const code = style({
  overflowX: "auto",
  borderRadius: vars.radius.md,
  background: vars.color.surface["1"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  fontSize: vars.font.size.sm,
});
globalStyle(`${code} pre`, { margin: 0, padding: vars.space["3"], background: "none !important" });
globalStyle(`${code} span`, { color: "light-dark(var(--shiki-light), var(--shiki-dark))" });

export const exampleHead = style({ display: "grid", gap: vars.space["1"] });

export const exampleTitle = style({
  margin: 0,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
});

export const note = style({
  margin: 0,
  color: vars.color.fgMuted,
  fontSize: vars.font.size.md,
  lineHeight: 1.5,
});

const stage = {
  boxSizing: "border-box",
  minWidth: 0,
  background: vars.color.surface["1"],
  border: line,
  borderRadius: vars.radius.lg,
} as const;

/** Where an example is shown: a row that wraps, a column, or the whole stage for a wide one. */
export const stageRow = style({
  ...stage,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["3"],
  padding: vars.space["6"],
});

export const stageColumn = style({
  ...stage,
  display: "grid",
  gap: vars.space["4"],
  justifyItems: "start",
  padding: vars.space["6"],
});

export const stageColumns = style({
  ...stage,
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 20rem))",
  alignItems: "start",
  gap: vars.space["6"],
  padding: vars.space["6"],
});

export const stageFill = style({ ...stage, overflow: "hidden" });

export const narrow = style({ width: "100%", maxWidth: "20rem" });

export const muted = style({ color: vars.color.fgMuted, fontSize: vars.font.size.sm });

/* The overview. */

export const hero = style({ display: "grid", gap: vars.space["5"], paddingBlock: vars.space["6"] });

export const heroTitle = style({
  margin: 0,
  fontSize: vars.font.size["4xl"],
  fontWeight: vars.font.weight.semibold,
  letterSpacing: "-0.02em",
  lineHeight: 1.15,
});

export const accent = style({ color: vars.color.intent.accent.text });

export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  gap: vars.space["3"],
  alignItems: "center",
});

export const install = style({
  justifySelf: "start",
  display: "inline-block",
  margin: 0,
  padding: `${vars.space["2"]} ${vars.space["3"]}`,
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.sm,
  background: vars.color.surface["2"],
  border: line,
  borderRadius: vars.radius.md,
});

export const features = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))",
  gap: vars.space["4"],
});

export const feature = style({
  display: "grid",
  alignContent: "start",
  gap: vars.space["2"],
  padding: vars.space["5"],
  background: vars.color.surface["1"],
  border: line,
  borderRadius: vars.radius.lg,
});

export const featureTitle = style({
  margin: 0,
  fontSize: vars.font.size.md,
  fontWeight: vars.font.weight.semibold,
});

/* The editor on the overview: a menu bar, then scene, viewport and inspector. */

export const editorDemo = style({
  display: "grid",
  gridTemplateRows: "auto minmax(0, 1fr)",
  height: "30rem",
  overflow: "hidden",
  background: vars.color.surface["1"],
  border: line,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.medium,
});

export const menuBar = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  padding: `${vars.space["1"]} ${vars.space["2"]}`,
  borderBottom: line,
});

export const paneHead = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["2"],
  height: vars.size.row,
  paddingInline: vars.space["3"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.semibold,
  borderBottom: line,
});

export const paneBody = style({
  padding: vars.space["2"],
  overflow: "auto",
  height: "100%",
  boxSizing: "border-box",
});

export const viewport = style({
  position: "relative",
  display: "grid",
  gridTemplateRows: "auto 1fr",
  height: "100%",
  background: vars.color.surface["0"],
});

export const viewportTools = style({ padding: vars.space["2"], borderBottom: line });

export const canvas = style({
  position: "relative",
  backgroundImage: `linear-gradient(${vars.color.border} 1px, transparent 1px), linear-gradient(90deg, ${vars.color.border} 1px, transparent 1px)`,
  backgroundSize: "24px 24px",
  backgroundPosition: "center",
});

export const selected = style({
  position: "absolute",
  insetBlockStart: "30%",
  insetInlineStart: "32%",
  width: "36%",
  height: "34%",
  background: vars.color.intent.accent.surface,
  border: `2px solid ${vars.color.intent.accent.solid}`,
  borderRadius: vars.radius.md,
});

/* Foundations. */

export const rampRow = style({
  display: "grid",
  gridTemplateColumns: "5rem repeat(11, 1fr)",
  gap: 3,
  alignItems: "center",
  width: "100%",
});

export const swatch = style({ height: "2rem", borderRadius: vars.radius.sm });

export const intentChip = style({
  display: "grid",
  gap: vars.space["2"],
  padding: vars.space["3"],
  minWidth: "8rem",
  borderRadius: vars.radius.md,
});

export const solid = style({
  padding: `${vars.space["1"]} ${vars.space["2"]}`,
  borderRadius: vars.radius.sm,
});

/** The gap between two nesting levels: wide enough to read each tone. */
export const ringInset = vars.space["4"];

export const ring = style({ display: "grid", padding: ringInset });

export const outlined = style({ border: line });

export const core = style({
  display: "grid",
  placeItems: "center",
  width: "8rem",
  height: "3rem",
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
});

export const card = style({
  display: "grid",
  placeItems: "center",
  width: "9rem",
  height: "6rem",
  background: vars.color.overlay,
  borderRadius: vars.radius.lg,
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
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
    width: "11rem",
    height: "5.5rem",
    background: vars.color.intent.accent.surface,
    border: `${vars.border.thin} solid ${vars.color.intent.accent.border}`,
    fontSize: vars.font.size.sm,
  },
]);

export const radiusNaive = style([radiusInner, { borderRadius: "24px" }]);

export const spaceRow = style({
  display: "grid",
  gridTemplateColumns: "3rem 1fr",
  alignItems: "center",
  gap: vars.space["2"],
  width: "100%",
});

export const spaceBar = style({
  height: vars.space["2"],
  background: vars.color.intent.accent.solid,
  borderRadius: vars.radius.sm,
});

export const typeRow = style({
  display: "grid",
  gridTemplateColumns: "3rem 1fr",
  alignItems: "baseline",
  gap: vars.space["3"],
  width: "100%",
});

/* Small layout helpers for the examples. */

export const row = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["3"],
});

export const stack = style({ display: "grid", gap: vars.space["4"], alignContent: "start" });

export const splitFrame = style({ height: "16rem" });

export const paneText = style({
  padding: vars.space["3"],
  fontSize: vars.font.size.sm,
  color: vars.color.fgMuted,
});

/** A solid button in the page's ink, not the accent. */
export const inkButton = style({
  vars: buttonFill({ ground: vars.color.fg, ink: vars.color.surface["0"] }),
});
