import { style } from "@vanilla-extract/css";
import "@membrillo/design/base";
import { createGlobalDesignSystem, vars } from "@membrillo/design/theme";

createGlobalDesignSystem();

export const fill = style({ height: "100%" });

/** A panel's help, opened from its "?" in the tab strip. */
export const help = style({ width: "20rem", maxWidth: "calc(100vw - 2rem)" });

export const pad = style({
  display: "grid",
  alignContent: "start",
  gap: vars.space["2"],
  padding: vars.space["2"],
});

/** A label over the viewport, in screen space. */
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

/** An object in the scene viewport, in world units; selected, it is outlined. */
export const sceneObject = style({
  position: "absolute",
  display: "grid",
  placeItems: "center",
  boxSizing: "border-box",
  color: "white",
  fontSize: 11,
  textShadow: "0 1px 1px rgb(0 0 0 / 0.5)",
  border: `1px solid rgb(0 0 0 / 0.2)`,
  borderRadius: vars.radius.sm,
  cursor: "pointer",
  userSelect: "none",
  selectors: {
    "&[data-selected]": {
      outline: `2px solid ${vars.color.focusRing}`,
      outlineOffset: 2,
    },
  },
});

/** The Assets panel: a bar, then the explorer filling the rest. */
export const assets = style({ display: "flex", flexDirection: "column", height: "100%" });

export const assetsBar = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.space["2"],
  paddingInline: vars.space["2"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
});
