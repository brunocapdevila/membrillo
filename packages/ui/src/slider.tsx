import { useState, type ReactNode } from "react";
import { field, label as labelStyle } from "membrillo-design/styles/field";
import {
  slider,
  sliderFill,
  sliderInline,
  sliderOutput,
  sliderThumb,
  sliderTrack,
} from "membrillo-design/styles/slider";
import {
  Label,
  Slider as AriaSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  type SliderProps as AriaSliderProps,
} from "react-aria-components";
import { withClass } from "./class-names.ts";

export type SliderProps<T extends number | number[] = number> = AriaSliderProps<T> & {
  label?: ReactNode;
  /** `stack`: label and value above the track. `inline`: label, track and value on one row. */
  layout?: "stack" | "inline";
  /** Writes a value for the output; default: React Aria's, from `formatOptions`. */
  format?: (value: number) => string;
};

/**
 * A slider of one value, filled up to its thumb, or of a range, given an
 * array: a thumb a value, filled between the first and the last.
 */
export function Slider<T extends number | number[] = number>({
  label,
  layout = "stack",
  format,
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
      <SliderOutput className={sliderOutput}>
        {format ? ({ state }) => state.values.map(format).join(" – ") : undefined}
      </SliderOutput>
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
