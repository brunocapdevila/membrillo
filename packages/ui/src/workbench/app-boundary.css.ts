import { style } from "@vanilla-extract/css";
import { vars } from "@membrillo/design/theme";

// The whole page stopped: what happened, and a reload. Centred in the page, in the theme the page
// has: an app that puts its theme on from inside what stopped (an effect) loses it with it.

export const page = style({
  boxSizing: "border-box",
  minHeight: "100vh",
  display: "grid",
  placeItems: "center",
  padding: vars.space["4"],
  background: vars.color.surface["1"],
  color: vars.color.fg,
});

export const card = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: vars.space["3"],
  maxWidth: "36rem",
});

export const heading = style({
  margin: 0,
  fontSize: "1.25rem",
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

export const note = style({ margin: 0 });
