import { style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { disabled, focusVisible, hovered, selected } from "./states.ts";

export const tabs = style({ display: "flex", flexDirection: "column", minHeight: 0 });

/** Tabs drawn as a line under the selected one (pages), or as boxes (documents, dock groups). */
export const tabList = recipe({
  base: {
    display: "flex",
    alignItems: "flex-end",
    minWidth: 0,
    overflowX: "auto",
    // A bar would lie over the tabs' names: the one selected is scrolled to, the rest a swipe away.
    scrollbarWidth: "none",
  },
  variants: {
    variant: {
      line: {
        gap: vars.space["3"],
        borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
      },
      box: { gap: 0, background: vars.color.surface["2"] },
    },
  },
  defaultVariants: { variant: "line" },
});

export const tab = recipe({
  base: {
    display: "flex",
    alignItems: "center",
    gap: vars.space["1.5"],
    minHeight: vars.size.control.md,
    paddingInline: vars.space["2"],
    fontSize: vars.font.size.control,
    color: vars.color.fgMuted,
    whiteSpace: "nowrap",
    cursor: "default",
    userSelect: "none",
    outline: "none",
    selectors: {
      [hovered]: { color: vars.color.fg },
      [selected]: { color: vars.color.fg },
      [focusVisible]: { ...focusRing, outlineOffset: "-2px" },
      [disabled]: { opacity: vars.opacity.disabled },
    },
  },
  variants: {
    variant: {
      line: {
        marginBottom: `calc(-1 * ${vars.border.thin})`,
        borderBottom: `${vars.border.thick} solid transparent`,
        selectors: { [selected]: { borderBottomColor: vars.color.intent.accent.solid } },
      },
      box: {
        paddingInline: vars.space["3"],
        borderInlineEnd: `${vars.border.thin} solid ${vars.color.border}`,
        borderTop: `${vars.border.thick} solid transparent`,
        selectors: {
          [hovered]: { background: vars.color.surface["3"] },
          [selected]: {
            background: vars.color.surface["1"],
            borderTopColor: vars.color.intent.accent.solid,
          },
        },
      },
    },
  },
  defaultVariants: { variant: "line" },
});

export type TabVariants = RecipeVariants<typeof tab>;

export const tabPanel = style({ flex: "1 1 auto", minHeight: 0, outline: "none" });
