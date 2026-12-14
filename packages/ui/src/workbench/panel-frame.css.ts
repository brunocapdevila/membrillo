import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@membrillo/design/theme";

// A dock panel's inside: its bar (its own controls) over its body. Its help is a "?" in its tab strip.

export const panel = style({ display: "flex", flexDirection: "column", minHeight: "100%" });

/** A panel whose children fill it: as tall as the dock's body, which is sized. */
export const panelFill = style({ height: "100%" });

export const bar = style({
  position: "sticky",
  top: 0,
  zIndex: 1,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["2"],
  minHeight: vars.size.control.lg,
  paddingBlock: vars.space["1"],
  paddingInline: vars.space["2"],
  background: vars.color.surface["1"],
  borderBottom: `${vars.border.thin} solid ${vars.color.separator}`,
});

/** What pushes the panel's own buttons to the bar's end. */
export const barEnd = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["2"],
  marginInlineStart: "auto",
});

export const body = style({
  display: "grid",
  alignContent: "start",
  gap: vars.space["3"],
  padding: vars.space["3"],
  minWidth: 0,
});

/** The help's popover: what the panel shows, what to try, what to see. */
export const help = style({ width: "24rem", maxWidth: "calc(100vw - 2rem)" });
globalStyle(`${help} p`, { margin: 0, marginBlockEnd: vars.space["3"] });
globalStyle(`${help} dl`, { display: "grid", gap: vars.space["0.5"], margin: 0 });
globalStyle(`${help} dt`, { fontWeight: vars.font.weight.semibold });
globalStyle(`${help} dd`, {
  margin: 0,
  marginBlockEnd: vars.space["2"],
  color: vars.color.fgMuted,
});
