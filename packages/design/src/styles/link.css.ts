import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { disabled } from "./states.ts";

/** A link: accent text, underlined on hover; quiet in breadcrumbs. */
export const link = style({
  color: vars.color.intent.accent.text,
  textDecoration: "none",
  textUnderlineOffset: "0.2em",
  borderRadius: vars.radius.sm,
  outline: "none",
  cursor: "pointer",
  selectors: {
    "&[data-hovered]": { textDecoration: "underline" },
    "&[data-pressed]": { opacity: vars.opacity.muted },
    "&[data-focus-visible]": focusRing,
    "&[data-current]": {
      color: vars.color.fg,
      fontWeight: vars.font.weight.medium,
      cursor: "default",
    },
    [disabled]: { color: vars.color.fgSubtle, cursor: "default", textDecoration: "none" },
  },
});

export const breadcrumbs = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["1"],
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontSize: vars.font.size.control,
});

/** One crumb: a link, then a separator unless it is the last. */
export const breadcrumb = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  selectors: {
    "&:not(:last-child)::after": { content: '"/"', color: vars.color.fgSubtle },
  },
});

export const breadcrumbLink = style([link, { color: vars.color.fgMuted }]);
