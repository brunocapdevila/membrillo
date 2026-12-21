import { createSprinkles, defineProperties } from "@vanilla-extract/sprinkles";
import { vars } from "../theme/contract.css.ts";
import { roundCorners } from "../theme/radius.ts";

/**
 * Atomic classes over the tokens. Layout properties take viewport breakpoints
 * for websites (`{ base: "column", md: "row" }`); the rest are unconditional.
 */

const space = vars.space;
const margins = { ...space, auto: "auto" };

const layout = defineProperties({
  conditions: {
    base: {},
    sm: { "@media": "screen and (min-width: 640px)" },
    md: { "@media": "screen and (min-width: 768px)" },
    lg: { "@media": "screen and (min-width: 1024px)" },
    xl: { "@media": "screen and (min-width: 1280px)" },
  },
  defaultCondition: "base",
  properties: {
    display: ["none", "block", "inline", "inline-block", "flex", "inline-flex", "grid", "contents"],
    flexDirection: ["row", "column", "row-reverse", "column-reverse"],
    flexWrap: ["nowrap", "wrap"],
    alignItems: ["stretch", "flex-start", "center", "flex-end", "baseline"],
    justifyContent: ["flex-start", "center", "flex-end", "space-between", "space-around"],
    alignSelf: ["auto", "stretch", "flex-start", "center", "flex-end"],
    gap: space,
    rowGap: space,
    columnGap: space,
    paddingTop: space,
    paddingRight: space,
    paddingBottom: space,
    paddingLeft: space,
    marginTop: margins,
    marginRight: margins,
    marginBottom: margins,
    marginLeft: margins,
    textAlign: ["left", "center", "right"],
    width: { auto: "auto", full: "100%" },
    height: { auto: "auto", full: "100%" },
  },
  shorthands: {
    padding: ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"],
    paddingX: ["paddingLeft", "paddingRight"],
    paddingY: ["paddingTop", "paddingBottom"],
    margin: ["marginTop", "marginRight", "marginBottom", "marginLeft"],
    marginX: ["marginLeft", "marginRight"],
    marginY: ["marginTop", "marginBottom"],
    placeItems: ["alignItems", "justifyContent"],
  },
});

const surfaces = {
  surface0: vars.color.surface["0"],
  surface1: vars.color.surface["1"],
  surface2: vars.color.surface["2"],
  surface3: vars.color.surface["3"],
  surface4: vars.color.surface["4"],
  surface5: vars.color.surface["5"],
  overlay: vars.color.overlay,
  transparent: "transparent",
};

const appearance = defineProperties({
  properties: {
    color: {
      fg: vars.color.fg,
      muted: vars.color.fgMuted,
      subtle: vars.color.fgSubtle,
      accent: vars.color.intent.accent.text,
      danger: vars.color.intent.danger.text,
      warning: vars.color.intent.warning.text,
      success: vars.color.intent.success.text,
      info: vars.color.intent.info.text,
    },
    background: surfaces,
    border: {
      none: "none",
      thin: `${vars.border.thin} solid ${vars.color.border}`,
      strong: `${vars.border.thin} solid ${vars.color.borderStrong}`,
    },
    // A capsule's ends stay round whatever the theme's corner shape.
    borderRadius: { ...vars.radius, full: roundCorners(vars.radius.full) },
    boxShadow: vars.shadow,
    fontFamily: vars.font.family,
    fontSize: vars.font.size,
    fontWeight: vars.font.weight,
    lineHeight: vars.font.lineHeight,
    position: ["static", "relative", "absolute", "sticky"],
    overflow: ["visible", "hidden", "auto"],
    flex: { "1": "1 1 0%", auto: "1 1 auto", none: "none" },
    flexShrink: { "0": "0", "1": "1" },
    minWidth: { "0": "0" },
    minHeight: { "0": "0" },
  },
});

export const sprinkles = createSprinkles(layout, appearance);
export type Sprinkles = Parameters<typeof sprinkles>[0];
