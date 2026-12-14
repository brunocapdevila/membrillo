import { style } from "@vanilla-extract/css";
import { vars } from "@membrillo/design/theme";

// The count in a status bar, always there and always as wide, and the console it opens above it.

const mono = vars.font.family.mono;

/** The trigger: an icon and a count in a slot of fixed width, so nothing beside it moves. */
export const trigger = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space["1"],
});

export const count = style({
  display: "inline-block",
  minWidth: "2ch",
  textAlign: "start",
  fontFamily: mono,
  fontVariantNumeric: "tabular-nums",
});

export const quiet = style({ color: vars.color.fgSubtle });

/** Errors: the danger button (white on its fill), readable on any status bar, a theme's colour too. */
export const loud = style({ fontWeight: 600 });

/** The console: a fixed size, so rows coming in never resize it. */
export const panel = style({
  display: "flex",
  flexDirection: "column",
  width: "min(44rem, 92vw)",
  height: "min(20rem, 60vh)",
  outline: "none",
  fontFamily: mono,
  fontSize: vars.font.size.xs,
});

export const toolbar = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["2"],
  paddingBlock: vars.space["1"],
  paddingInline: vars.space["2"],
  borderBottom: `1px solid ${vars.color.border}`,
  fontFamily: vars.font.family.ui,
  color: vars.color.fgMuted,
});

export const spacer = style({ flex: "1 1 auto" });

export const rows = style({
  flex: "1 1 auto",
  overflowY: "auto",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const empty = style({ padding: vars.space["2"], color: vars.color.fgSubtle });

export const row = style({
  borderBottom: `1px solid ${vars.color.border}`,
  background: vars.color.intent.danger.surface,
  color: vars.color.intent.danger.text,
});

export const summary = style({
  display: "grid",
  gridTemplateColumns: "auto 1fr auto",
  alignItems: "baseline",
  gap: vars.space["2"],
  paddingBlock: "3px",
  paddingInline: vars.space["2"],
  cursor: "default",
  listStyle: "none",
  selectors: { "&::-webkit-details-marker": { display: "none" } },
});

export const mark = style({ alignSelf: "center" });

export const message = style({ overflowWrap: "anywhere", whiteSpace: "pre-wrap" });

export const source = style({ color: vars.color.fgSubtle, whiteSpace: "nowrap" });

export const detail = style({
  display: "flex",
  alignItems: "flex-start",
  gap: vars.space["2"],
  paddingBlock: vars.space["1"],
  paddingInlineStart: `calc(${vars.space["2"]} * 2 + 1em)`,
  paddingInlineEnd: vars.space["2"],
});

export const stack = style({
  flex: "1 1 auto",
  margin: 0,
  overflowX: "auto",
  whiteSpace: "pre",
  color: vars.color.fgMuted,
});
