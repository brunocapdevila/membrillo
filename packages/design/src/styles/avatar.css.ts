import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { forcedFocus } from "./focus.ts";
import { roundCorners } from "../theme/radius.ts";

/** Avatars in a row, each over the one before, as a shared document's people are shown. */
export const avatarStack = style({
  display: "inline-flex",
  alignItems: "center",
  flexDirection: "row",
  // Room for the focus ring, which the bar's clipping would cut.
  padding: "2px",
});

/** One person: their picture, or their first letter on their colour, in a ring of the page's surface. */
export const avatar = style([
  forcedFocus("&[data-focus-visible]"),
  {
    flex: "none",
    boxSizing: "border-box",
    width: "22px",
    height: "22px",
    ...roundCorners("50%"),
    display: "inline-grid",
    placeItems: "center",
    overflow: "hidden",
    fontFamily: vars.font.family.ui,
    fontSize: "11px",
    fontWeight: 600,
    lineHeight: 1,
    color: "white",
    textShadow: "0 1px 1px rgb(0 0 0 / 0.35)",
    boxShadow: `0 0 0 2px ${vars.color.surface["1"]}`,
    cursor: "default",
    userSelect: "none",
    outline: "none",
    selectors: {
      "& + &": { marginInlineStart: "-5px" },
      "&[data-focus-visible]": {
        boxShadow: `0 0 0 2px ${vars.color.surface["1"]}, 0 0 0 4px ${vars.color.focusRing}`,
      },
    },
  },
]);

/** The picture, filling its circle. */
export const avatarPicture = style({
  width: "100%",
  height: "100%",
  objectFit: "cover",
});

/** How many more there are than fit: "+3", quiet. */
export const avatarMore = style({
  background: vars.color.surface["3"],
  color: vars.color.fgMuted,
  textShadow: "none",
  fontSize: "10px",
});
