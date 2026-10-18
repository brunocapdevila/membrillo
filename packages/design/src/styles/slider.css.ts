import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";

export const slider = style({
  display: "grid",
  gridTemplateColumns: "1fr auto",
  alignItems: "center",
  gap: vars.space["1"],
  fontSize: vars.font.size.control,
});

/** Label, track and value on one row: an inspector's property row. */
export const sliderInline = style({
  gridTemplateColumns: "minmax(5rem, 30%) minmax(0, 1fr) minmax(3.5rem, auto)",
  columnGap: vars.space["2"],
});

export const sliderOutput = style({
  color: vars.color.fgMuted,
  fontVariantNumeric: "tabular-nums",
  selectors: {
    [`${sliderInline} &`]: { gridColumn: "3", gridRow: "1", textAlign: "end" },
  },
});

export const sliderTrack = style({
  position: "relative",
  gridColumn: "1 / -1",
  height: vars.size.control.sm,
  selectors: {
    // Inline, the track sits between the label and the value.
    [`${sliderInline} &`]: { gridColumn: "2", gridRow: "1" },
    "&::before": {
      content: "",
      position: "absolute",
      insetInline: 0,
      top: "50%",
      height: 4,
      transform: "translateY(-50%)",
      background: vars.color.surface["4"],
      borderRadius: vars.radius.full,
    },
  },
});

/** The filled part of the track, sized by the component from the value. */
export const sliderFill = style({
  position: "absolute",
  left: 0,
  top: "50%",
  height: 4,
  transform: "translateY(-50%)",
  background: vars.color.intent.accent.solid,
  borderRadius: vars.radius.full,
});

export const sliderThumb = style({
  top: "50%",
  width: 14,
  height: 14,
  background: vars.color.overlay,
  border: `${vars.border.thick} solid ${vars.color.intent.accent.solid}`,
  borderRadius: vars.radius.full,
  boxShadow: vars.shadow.low,
  selectors: {
    "&[data-dragging]": { background: vars.color.intent.accent.solid },
    "&[data-focus-visible]": focusRing,
  },
});
