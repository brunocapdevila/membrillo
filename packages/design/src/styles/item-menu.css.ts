import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

/**
 * An item's ⋯ menu, in a row, a header or a tile (its host, `data-menu-host`): no room of its own, so
 * what the item says has all of its width. It stands over the end of that, against the start of the
 * box it is written in (an `itemEnd`), and shows while the item is pointed at, the keyboard is on
 * either, or its menu is open. Not while the item is merely chosen: it would stay over the name
 * after the pointer left. Where nothing hovers (a touch screen) it is always there, in the line. With no
 * host round it (`data-hosted` absent) it is a plain button where it is written.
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
    "[data-menu-host]:hover &[data-hosted]": { opacity: 1 },
    "[data-menu-host][data-focus-visible] &[data-hosted]": { opacity: 1 },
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
