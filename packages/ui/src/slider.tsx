import {
  field,
  label as labelStyle,
  slider,
  sliderFill,
  sliderOutput,
  sliderThumb,
  sliderTrack,
} from "membrillo-design/styles";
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
  label?: string;
};

/**
 * A slider of one value, filled up to its thumb, or of a range, given an
 * array: a thumb a value, filled between the first and the last.
 */
export function Slider<T extends number | number[] = number>({
  label,
  className,
  ...props
}: SliderProps<T>) {
  return (
    <AriaSlider {...props} className={withClass(`${field()} ${slider}`, className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <SliderOutput className={sliderOutput} />
      <SliderTrack className={sliderTrack}>
        {({ state }) => {
          const last = state.values.length - 1;
          const from = last > 0 ? state.getThumbPercent(0) : 0;
          const to = state.getThumbPercent(last);
          return (
            <>
              <div
                className={sliderFill}
                style={{ left: `${from * 100}%`, width: `${(to - from) * 100}%` }}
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
