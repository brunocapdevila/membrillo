import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { disabled } from "./states.ts";
import { roundCorners } from "../theme/radius.ts";

/**
 * Colour controls. React Aria paints the gradients and the swatches inline;
 * these give them a size, a shape and a thumb. A checkerboard shows through
 * where the colour is translucent.
 */

/** A checkerboard background, layered under a translucent colour. */
export const checkerboard = "repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 50% / 8px 8px";

export const colorArea = style({
  width: "100%",
  aspectRatio: "4 / 3",
  minWidth: "8rem",
  borderRadius: vars.radius.md,
  flexShrink: 0,
  selectors: { [disabled]: { opacity: vars.opacity.disabled } },
});

/** The thumb on an area, slider or wheel: a ring filled with the colour it picks. */
export const colorThumb = style({
  boxSizing: "border-box",
  width: 16,
  height: 16,
  border: "2px solid white",
  ...roundCorners(vars.radius.full),
  boxShadow: "0 0 0 1px rgb(0 0 0 / 0.35), inset 0 0 0 1px rgb(0 0 0 / 0.35)",
  selectors: {
    "&[data-dragging]": { width: 20, height: 20 },
    "&[data-focus-visible]": { width: 20, height: 20, ...focusRing },
  },
});

export const colorSlider = style({
  display: "grid",
  gridTemplateColumns: "1fr auto",
  alignItems: "center",
  gap: vars.space["1"],
  fontSize: vars.font.size.control,
  selectors: { [disabled]: { opacity: vars.opacity.disabled } },
});

/** The track paints its own gradient; under it, a checkerboard for alpha. */
export const colorSliderTrack = style({
  gridColumn: "1 / -1",
  height: 14,
  ...roundCorners(vars.radius.full),
  boxShadow: `inset 0 0 0 1px rgb(0 0 0 / 0.1)`,
});

export const colorSliderThumb = style([colorThumb, { top: "50%" }]);

export const colorWheel = style({ flexShrink: 0 });

export const colorWheelTrack = style({ borderRadius: vars.radius.full });

/** A swatch: a rounded square of colour, with a checkerboard under translucency. */
export const colorSwatch = style({
  flexShrink: 0,
  width: vars.size.control.sm,
  height: vars.size.control.sm,
  borderRadius: vars.radius.sm,
  boxShadow: `inset 0 0 0 1px rgb(0 0 0 / 0.12)`,
});

export const swatchPicker = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  gap: vars.space["1"],
});

export const swatchPickerItem = style({
  display: "flex",
  borderRadius: vars.radius.sm,
  outline: "none",
  selectors: {
    "&[data-focus-visible]": focusRing,
    "&[data-selected]": {
      outline: `${vars.border.thick} solid ${vars.color.fg}`,
      outlineOffset: "1px",
    },
  },
});

/** A colour picker's trigger: the swatch, then the colour's name or value. */
export const colorPickerTrigger = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space["2"],
  padding: 0,
  font: "inherit",
  fontSize: vars.font.size.control,
  color: vars.color.fg,
  background: "transparent",
  border: "none",
  borderRadius: vars.radius.sm,
  outline: "none",
  cursor: "default",
  selectors: { "&[data-focus-visible]": focusRing },
});

/** What a colour picker's popover holds: area, sliders, field and swatches. */
export const colorPickerPanel = style({
  display: "grid",
  gap: vars.space["2"],
  width: "14rem",
  padding: vars.space["1"],
});
