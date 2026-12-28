import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

/**
 * Items may stand within an item (a list's rows, in a field with a menu of its own), and a pointer over
 * one is over all those round it. The item pointed at is the innermost: hovered, with none hovered in it.
 */
const pointedAt = "[data-menu-host]:hover:not(:has([data-menu-host]:hover))";

/** The item the keyboard is on. */
const focused = "[data-menu-host][data-focus-visible]";

/** The ⋯ of the item a selector found, not of the items `within` it. */
const notOf = (within: string) => `:not(${within} *)`;

/**
 * An item's ⋯ menu, in a row, a header or a tile (its host, `data-menu-host`): no room of its own, so
 * what the item says has all of its width. It stands over the end of that, against the start of the
 * box it is written in (an `itemEnd`), and shows while the item is pointed at, the keyboard is on
 * either, or its menu is open. With items in items, one ⋯ shows: that of the item itself, none round
 * it or within it. Not while the item is merely chosen: it would stay over the name after the pointer
 * left. Where nothing hovers (a touch screen) it is always there, in the line. With no host round it
 * (`data-hosted` absent) it is a plain button where it is written.
 */
export const itemMenu = style({
  display: "inline-grid",
  verticalAlign: "middle",
  placeItems: "center",
  width: "max-content",
  selectors: {
    "&[data-hosted]": {
      position: "absolute",
      insetBlock: 0,
      insetInlineEnd: "100%",
      zIndex: 1,
      paddingInlineEnd: vars.space["0.5"],
      opacity: 0,
    },
    [`${pointedAt} &[data-hosted]${notOf("[data-menu-host]:not(:hover)")}`]: { opacity: 1 },
    [`${focused} &[data-hosted]${notOf(`${focused} [data-menu-host]`)}`]: { opacity: 1 },
    "&[data-hosted]:has(:focus-visible)": { opacity: 1 },
    "&[data-hosted][data-open]": { opacity: 1 },
    "&:empty": { display: "none" },
  },
  "@media": {
    "(hover: none)": {
      selectors: { "&[data-hosted]": { position: "static", opacity: 1 } },
    },
  },
});

/** The plate under the ⋯, so it reads over the end of a name, a number or a track. */
globalStyle(`${itemMenu}[data-hosted] > button`, {
  background: vars.color.overlay,
  boxShadow: vars.shadow.low,
});

/** Where a right-click was, for its menu to open at: a point of the page, nothing drawn. */
export const itemMenuAnchor = style({
  position: "fixed",
  width: 1,
  height: 1,
  pointerEvents: "none",
});

/** What stays at an item's end (its badges), its ⋯ over what comes before. */
export const itemEnd = style({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  alignSelf: "stretch",
  flexShrink: 0,
});
