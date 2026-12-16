import { keyframes, style, globalStyle } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

const fade = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const rise = keyframes({
  from: { opacity: 0, transform: "translateY(4px) scale(0.98)" },
  to: { opacity: 1, transform: "none" },
});

// A floating surface is portalled to the page's body, out of the app's root: it names its own
// font, or a page without membrillo's base styles draws it in the browser's serif.

export const tooltip = style({
  maxWidth: "20rem",
  fontFamily: vars.font.family.ui,
  paddingBlock: vars.space["1"],
  paddingInline: vars.space["2"],
  // A label, not a surface to work in: the text's colour as its ground, so it stands off
  // whatever it is over, in either mode, with no line round it.
  color: vars.color.role.raised,
  background: vars.color.fg,
  borderRadius: vars.radius.md,
  boxShadow: vars.shadow.low,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.medium,
  selectors: {
    "&[data-entering]": { animation: `${fade} ${vars.motion.duration.fast}` },
    "&[data-exiting]": { animation: `${fade} ${vars.motion.duration.fast} reverse` },
  },
});

/**
 * A tooltip's point: a triangle of its ground, drawn pointing down (as above its trigger) and
 * turned to the side the tooltip opens from.
 */
export const tooltipArrow = style({ lineHeight: 0 });
globalStyle(`${tooltipArrow} svg`, { display: "block", fill: vars.color.fg });
globalStyle(`${tooltipArrow}[data-placement="bottom"] svg`, { transform: "rotate(180deg)" });
globalStyle(`${tooltipArrow}[data-placement="right"] svg`, { transform: "rotate(90deg)" });
globalStyle(`${tooltipArrow}[data-placement="left"] svg`, { transform: "rotate(-90deg)" });

export const modalOverlay = style({
  position: "fixed",
  inset: 0,
  zIndex: vars.zIndex.overlay,
  display: "grid",
  placeItems: "center",
  padding: vars.space["4"],
  background: vars.color.scrim,
  selectors: {
    "&[data-entering]": { animation: `${fade} ${vars.motion.duration.normal}` },
    "&[data-exiting]": { animation: `${fade} ${vars.motion.duration.fast} reverse` },
  },
});

export const modal = style({
  width: "min(32rem, 100%)",
  maxHeight: "100%",
  overflow: "auto",
  // Scrolled to its end, the page under it does not take over the scroll.
  overscrollBehavior: "contain",
  fontFamily: vars.font.family.ui,
  color: vars.color.fg,
  background: vars.color.glass,
  backdropFilter: vars.backdrop.glass,
  WebkitBackdropFilter: vars.backdrop.glass,
  border: `${vars.border.thin} solid ${vars.color.glassEdge}`,
  borderRadius: vars.radius.xl,
  boxShadow: vars.shadow.high,
  outline: "none",
  selectors: {
    "&[data-entering]": {
      animation: `${rise} ${vars.motion.duration.normal} ${vars.motion.easing.enter}`,
    },
  },
});

export const dialog = style({
  display: "grid",
  gap: vars.space["3"],
  padding: vars.space["5"],
  outline: "none",
});

export const dialogHeading = style({
  margin: 0,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
});

export const dialogActions = style({
  display: "flex",
  justifyContent: "flex-end",
  gap: vars.space["2"],
  marginTop: vars.space["2"],
});

export const toastRegion = style({
  position: "fixed",
  insetBlockEnd: vars.space["4"],
  insetInlineEnd: vars.space["4"],
  zIndex: vars.zIndex.toast,
  display: "flex",
  flexDirection: "column-reverse",
  gap: vars.space["2"],
  outline: "none",
});

export const toast = style({
  display: "flex",
  fontFamily: vars.font.family.ui,
  alignItems: "center",
  gap: vars.space["3"],
  minWidth: "16rem",
  paddingBlock: vars.space["2"],
  paddingInlineStart: vars.space["3"],
  paddingInlineEnd: vars.space["1"],
  fontSize: vars.font.size.control,
  color: vars.color.fg,
  background: vars.color.glass,
  backdropFilter: vars.backdrop.glass,
  WebkitBackdropFilter: vars.backdrop.glass,
  border: `${vars.border.thin} solid ${vars.color.glassEdge}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.medium,
  outline: "none",
  animation: `${rise} ${vars.motion.duration.normal} ${vars.motion.easing.enter}`,
});

export const toastContent = style({ display: "grid", gap: vars.space["0.5"], flex: "1 1 auto" });
export const toastTitle = style({ fontWeight: vars.font.weight.semibold });
export const toastDescription = style({ color: vars.color.fgMuted });
