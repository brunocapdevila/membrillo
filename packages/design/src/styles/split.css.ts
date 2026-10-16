import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

/** A split view: panes in a row or a column, with a line to drag between each. */
export const splitView = style({
  display: "flex",
  minWidth: 0,
  minHeight: 0,
  width: "100%",
  height: "100%",
});

export const splitPane = style({
  position: "relative",
  minWidth: 0,
  minHeight: 0,
  overflow: "auto",
  selectors: { "&[data-collapsed]": { overflow: "hidden" } },
});

/** The line between two panes, with a wider grab area than it draws. */
export const splitGutter = style({
  position: "relative",
  zIndex: 1,
  flex: "0 0 auto",
  background: vars.color.border,
  touchAction: "none",
  outline: "none",
  selectors: {
    "&::after": { content: "", position: "absolute", inset: -3 },
    "&[aria-orientation=vertical]": { width: vars.border.thin, cursor: "col-resize" },
    "&[aria-orientation=horizontal]": { height: vars.border.thin, cursor: "row-resize" },
    "&:hover, &[data-dragging], &:focus-visible": { background: vars.color.focusRing },
    // A collapsed neighbour: a thicker line says there is something to open.
    "&[data-collapsed][aria-orientation=vertical]": { width: vars.border.thick },
    "&[data-collapsed][aria-orientation=horizontal]": { height: vars.border.thick },
  },
});
