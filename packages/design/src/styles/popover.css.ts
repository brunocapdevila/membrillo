import { keyframes, style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

const enter = keyframes({
  from: { opacity: 0, transform: "translateY(-2px) scale(0.98)" },
  to: { opacity: 1, transform: "none" },
});

/** Inside padding of a popover: the menu items' radius is built on it. */
export const popoverPadding = vars.space["1"];

/**
 * A floating surface: menus, selects, pickers and plain popovers. Portalled to the page's body,
 * it names its own font (overlays.css.ts).
 */
export const popover = style({
  boxSizing: "border-box",
  fontFamily: vars.font.family.ui,
  padding: popoverPadding,
  background: vars.color.glass,
  backdropFilter: vars.backdrop.glass,
  WebkitBackdropFilter: vars.backdrop.glass,
  color: vars.color.fg,
  border: `${vars.border.thin} solid ${vars.color.glassEdge}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.medium,
  outline: "none",
  overflow: "auto",
  // Scrolled to its end, the page under it does not take over the scroll.
  overscrollBehavior: "contain",
  selectors: {
    // A submenu rises by its padding and border, so its first item is level
    // with the item that opened it.
    "&[data-trigger=SubmenuTrigger]": {
      marginBlockStart: `calc(-1 * (${popoverPadding} + ${vars.border.thin}))`,
    },
    "&[data-entering]": {
      animation: `${enter} ${vars.motion.duration.fast} ${vars.motion.easing.enter}`,
    },
    "&[data-exiting]": {
      animation: `${enter} ${vars.motion.duration.fast} ${vars.motion.easing.exit} reverse`,
    },
  },
});
