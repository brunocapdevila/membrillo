import { style } from "@vanilla-extract/css";
import "membrillo-design/base";
import { createGlobalDesignSystem, vars } from "membrillo-design/theme";

createGlobalDesignSystem();

export const fill = style({ height: "100%" });

export const pad = style({
  display: "grid",
  alignContent: "start",
  gap: vars.space["2"],
  padding: vars.space["2"],
});

/** A stand-in for a 3D view: a grid on the ground, a horizon. */
export const viewport = style({
  position: "absolute",
  inset: 0,
  background: `linear-gradient(${vars.color.surface["3"]}, ${vars.color.surface["1"]} 55%, ${vars.color.surface["4"]} 55%)`,
  backgroundSize: "100% 100%",
  selectors: {
    "&::after": {
      content: "",
      position: "absolute",
      inset: "55% 0 0 0",
      backgroundImage: `linear-gradient(${vars.color.border} 1px, transparent 1px), linear-gradient(90deg, ${vars.color.border} 1px, transparent 1px)`,
      backgroundSize: "32px 32px",
      transform: "perspective(400px) rotateX(55deg)",
      transformOrigin: "top",
    },
  },
});

export const viewportLabel = style({
  position: "absolute",
  top: vars.space["2"],
  left: vars.space["2"],
  zIndex: 1,
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
});

export const log = style({
  margin: 0,
  padding: vars.space["2"],
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.xs,
  lineHeight: vars.font.lineHeight.relaxed,
  color: vars.color.fgMuted,
  whiteSpace: "pre-wrap",
});

export const warn = style({ color: vars.color.intent.warning.text });
export const error = style({ color: vars.color.intent.danger.text });
