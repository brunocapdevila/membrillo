import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";

/** A short word about something (2D, Draft): `onPicture` to stay legible over any image. */
export const badge = recipe({
  base: {
    display: "inline-block",
    padding: "0 4px",
    borderRadius: vars.radius.sm,
    fontFamily: vars.font.family.mono,
    fontSize: "10px",
    lineHeight: "16px",
    whiteSpace: "nowrap",
  },
  variants: {
    tone: {
      plain: { background: vars.color.surface["3"], color: vars.color.fgMuted },
      onPicture: { background: "rgb(0 0 0 / 0.55)", color: "white" },
    },
  },
  defaultVariants: { tone: "plain" },
});

export type BadgeVariants = RecipeVariants<typeof badge>;
