import { useState, type ReactNode } from "react";
import { field, label as labelStyle } from "@membrillo/design/styles/field";
import {
  slider,
  sliderFill,
  sliderInline,
  sliderOutput,
  sliderThumb,
  sliderTrack,
} from "@membrillo/design/styles/slider";
import {
  Label,
  Slider as AriaSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  type SliderProps as AriaSliderProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";

export type SliderProps<T extends number | number[] = number> = AriaSliderProps<T> & {
  label?: ReactNode;
  /** `stack`: label and value above the track. `inline`: label, track and value on one row. */
  layout?: "stack" | "inline";
  /** Writes a value for the output; default: React Aria's, from `formatOptions`. */
  format?: (value: number) => string;
  /** Whether its value is written beside it (default); off, the track alone, as a mixer's fader. */
  output?: boolean;
  /** `sm`: a thinner line and a smaller thumb, for a dense row (an inspector's). Default `md`. */
  size?: "md" | "sm";
};

/**
 * A slider of one value, filled up to its thumb, or of a range, given an
 * array: a thumb a value, filled between the first and the last.
 */
export function Slider<T extends number | number[] = number>({
  label,
  layout = "stack",
  format,
  output = true,
  size = "md",
  className,
  ...props
}: SliderProps<T>) {
  const [current, setCurrent] = useState<T | undefined>(props.defaultValue);
  const classes = `${field()} ${slider}${layout === "inline" ? ` ${sliderInline}` : ""}`;
  return (
    <AriaSlider
      {...props}
      value={props.value ?? current}
      onChange={(value) => {
        setCurrent(value);
        props.onChange?.(value);
      }}
      className={withClass(classes, className)}
      // Inline with no label of its own (named by aria-label): track and value only.
      data-unlabelled={label === undefined || undefined}
      data-bare={!output || undefined}
      data-size={size === "sm" ? "sm" : undefined}
      onDoubleClick={(event) => {
        props.onDoubleClick?.(event);
        if (event.defaultPrevented || props.defaultValue === undefined) return;
        setCurrent(props.defaultValue);
        props.onChange?.(props.defaultValue);
        props.onChangeEnd?.(props.defaultValue);
        event.preventDefault();
      }}
    >
      {label !== undefined && <Label className={labelStyle}>{label}</Label>}
      {output && (
        <SliderOutput className={sliderOutput}>
          {format ? ({ state }) => state.values.map(format).join(" – ") : undefined}
        </SliderOutput>
      )}
      <SliderTrack className={sliderTrack}>
        {({ state }) => {
          const last = state.values.length - 1;
          const from = last > 0 ? state.getThumbPercent(0) : 0;
          const to = state.getThumbPercent(last);
          return (
            <>
              <div
                className={sliderFill}
                style={
                  props.orientation === "vertical"
                    ? { bottom: `${from * 100}%`, height: `${(to - from) * 100}%` }
                    : { left: `${from * 100}%`, width: `${(to - from) * 100}%` }
                }
              />
              {state.values.map((_, index) => (
                <SliderThumb key={index} index={index} className={sliderThumb} />
              ))}
            </>
          );
        }}
      </SliderTrack>
    </AriaSlider>
  );
}
