import { useState, type ReactNode } from "react";
import {
  fader,
  faderCap,
  faderFill,
  faderLabel,
  faderOutput,
  faderTrack,
} from "@membrillo/design/styles/fader";
import { label as labelStyle } from "@membrillo/design/styles/field";
import {
  Label,
  Slider as AriaSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  type SliderProps as AriaSliderProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";

export type FaderProps = Omit<AriaSliderProps<number>, "orientation"> & {
  label?: ReactNode;
  /** Upright as on a mixing desk (the default), or lying down. */
  orientation?: "vertical" | "horizontal";
  /** Writes the value under (or beside) it; default: React Aria's, from `formatOptions`. */
  format?: (value: number) => string;
};

/**
 * A mixing desk's fader: one value, a cap riding a slot beside its scale,
 * upright or lying down. A slider's keys and gestures (arrows, Page Up and
 * Down, Home and End, a press on the slot); a double click puts back its
 * `defaultValue`. It is as long as its box: give it a height upright.
 */
export function Fader({
  label,
  orientation = "vertical",
  format,
  className,
  ...props
}: FaderProps) {
  const [current, setCurrent] = useState<number | undefined>(props.defaultValue);
  const upright = orientation === "vertical";
  return (
    <AriaSlider
      {...props}
      orientation={orientation}
      value={props.value ?? current}
      onChange={(value) => {
        setCurrent(value);
        props.onChange?.(value);
      }}
      className={withClass(fader, className)}
      onDoubleClick={(event) => {
        props.onDoubleClick?.(event);
        if (event.defaultPrevented || props.defaultValue === undefined) return;
        setCurrent(props.defaultValue);
        props.onChange?.(props.defaultValue);
        props.onChangeEnd?.(props.defaultValue);
        event.preventDefault();
      }}
    >
      {label !== undefined && <Label className={`${labelStyle} ${faderLabel}`}>{label}</Label>}
      <SliderOutput className={faderOutput}>
        {format ? ({ state }) => format(state.values[0]!) : undefined}
      </SliderOutput>
      <SliderTrack className={faderTrack}>
        {({ state }) => {
          const at = `${state.getThumbPercent(0) * 100}%`;
          return (
            <>
              <div
                className={faderFill}
                style={upright ? { height: `calc(${at} + 8px)` } : { width: `calc(${at} + 8px)` }}
              />
              <SliderThumb index={0} className={faderCap} />
            </>
          );
        }}
      </SliderTrack>
    </AriaSlider>
  );
}
