import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

export const choices = style({
  display: "grid",
  gap: vars.space["1"],
  minWidth: "14rem",
  maxWidth: "min(24rem, calc(100vw - 2rem))",
});
export const results = style({ maxHeight: "min(20rem, 50vh)", overflowY: "auto" });
export const empty = style({
  padding: vars.space["2"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
});
