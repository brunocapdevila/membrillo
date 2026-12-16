import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { forcedSelected } from "./states.ts";

/**
 * A rail of icon buttons along an edge: down it (`vertical`) or across it. Its items stand
 * from its start; a spacer sends what follows to its end.
 */
export const iconRail = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: vars.space["1"],
  flexShrink: 0,
  minWidth: 0,
  minHeight: 0,
  selectors: { '&[data-orientation="horizontal"]': { flexDirection: "row" } },
});

/** The room between the rail's start and its end: all there is. */
export const iconRailSpacer = style({ flex: "1 1 0", minWidth: 0, minHeight: 0 });

/** A line between two sets of items: across the rail. */
export const iconRailSeparator = style({
  flexShrink: 0,
  alignSelf: "stretch",
  height: vars.border.thin,
  marginInline: vars.space["1"],
  marginBlock: vars.space["0.5"],
  background: vars.color.border,
  selectors: {
    [`${iconRail}[data-orientation="horizontal"] > &`]: {
      width: vars.border.thin,
      height: "auto",
      marginInline: vars.space["0.5"],
      marginBlock: vars.space["1"],
    },
  },
});

/** An item: its icon at the icon size; one that is on (pressed, or showing its panel) filled. */
export const iconRailItem = style([
  forcedSelected('&:is([aria-pressed="true"], [aria-expanded="true"])'),
  {
    fontSize: vars.size.icon.md,
    selectors: {
      '&:is([aria-pressed="true"], [aria-expanded="true"])': {
        color: vars.color.fg,
        background: vars.color.state.hover,
      },
      '&:is([aria-pressed="true"], [aria-expanded="true"])[data-hovered]': {
        background: vars.color.state.pressed,
      },
    },
  },
]);
