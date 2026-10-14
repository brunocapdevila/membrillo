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

export type SliderProps = AriaSliderProps<number> & { label?: string };

/** A single-value slider: the track fills up to the thumb. */
export function Slider({ label, className, ...props }: SliderProps) {
  return (
    <AriaSlider {...props} className={withClass(`${field()} ${slider}`, className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <SliderOutput className={sliderOutput} />
      <SliderTrack className={sliderTrack}>
        {({ state }) => (
          <>
            <div className={sliderFill} style={{ width: `${state.getThumbPercent(0) * 100}%` }} />
            <SliderThumb className={sliderThumb} />
          </>
        )}
      </SliderTrack>
    </AriaSlider>
  );
}
