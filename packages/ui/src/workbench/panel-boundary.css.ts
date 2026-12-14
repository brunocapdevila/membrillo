import { style } from "@vanilla-extract/css";
import { vars } from "@membrillo/design/theme";

// A panel that stopped: what happened, and a way to draw it again. The rest of the app goes on.

export const failed = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: vars.space["2"],
  padding: vars.space["3"],
  color: vars.color.fg,
});

export const heading = style({
  margin: 0,
  font: "inherit",
  fontWeight: 600,
  color: vars.color.intent.danger.text,
});

export const message = style({
  margin: 0,
  maxWidth: "100%",
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
  fontFamily: "ui-monospace, monospace",
  color: vars.color.fgMuted,
});
