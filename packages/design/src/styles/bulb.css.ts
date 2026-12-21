import { createVar } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";
import { roundCorners } from "../theme/radius.ts";

const light = createVar();

/** A small toggle light: green for enabled, red for armed, dim when off. */
export const bulb = recipe({
  base: {
    flex: "none",
    width: 14,
    height: 14,
    padding: 0,
    ...roundCorners("50%"),
    border: `${vars.border.thin} solid ${vars.color.borderStrong}`,
    background: vars.color.surface["3"],
    cursor: "pointer",
    selectors: {
      '&[aria-pressed="true"]': {
        background: light,
        borderColor: light,
        boxShadow: `0 0 6px ${light}`,
      },
      "&:focus-visible": { outline: `2px solid ${vars.color.focusRing}`, outlineOffset: 2 },
      "&:disabled": { cursor: "default" },
    },
  },
  variants: {
    tone: {
      success: { vars: { [light]: vars.color.intent.success.solid } },
      danger: { vars: { [light]: vars.color.intent.danger.solid } },
    },
  },
  defaultVariants: { tone: "success" },
});
