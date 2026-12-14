import {
  checkerboard,
  colorArea,
  colorPickerPanel,
  colorPickerTrigger,
  colorSlider,
  colorSliderThumb,
  colorSliderTrack,
  colorSwatch,
  colorThumb,
  colorWheel,
  colorWheelTrack,
  swatchPicker,
  swatchPickerItem,
} from "@membrillo/design/styles/color";
import { field, input, label as labelStyle } from "@membrillo/design/styles/field";
import { sliderOutput } from "@membrillo/design/styles/slider";
import {
  Button as AriaButton,
  ColorArea as AriaColorArea,
  ColorField as AriaColorField,
  ColorPicker as AriaColorPicker,
  ColorSlider as AriaColorSlider,
  ColorSwatch as AriaColorSwatch,
  ColorSwatchPicker as AriaColorSwatchPicker,
  ColorSwatchPickerItem,
  ColorThumb,
  ColorWheel as AriaColorWheel,
  ColorWheelTrack,
  Dialog,
  DialogTrigger,
  Input,
  Label,
  SliderOutput,
  SliderTrack,
  type Color,
  type ColorAreaProps,
  type ColorFieldProps as AriaColorFieldProps,
  type ColorPickerProps as AriaColorPickerProps,
  type ColorSliderProps as AriaColorSliderProps,
  type ColorSwatchPickerProps as AriaColorSwatchPickerProps,
  type ColorSwatchProps,
  type ColorWheelProps as AriaColorWheelProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";
import { Popover } from "../overlays/popover.tsx";

/** A two-channel square: saturation and brightness by default. */
export function ColorArea({ className, ...props }: ColorAreaProps) {
  return (
    <AriaColorArea {...props} className={withClass(colorArea, className)}>
      <ColorThumb className={colorThumb} />
    </AriaColorArea>
  );
}

export type ColorSliderProps = AriaColorSliderProps & { label?: string };

/** One channel of a colour; the alpha channel shows a checkerboard through it. */
export function ColorSlider({ label, className, ...props }: ColorSliderProps) {
  const alpha = props.channel === "alpha";
  return (
    <AriaColorSlider {...props} className={withClass(colorSlider, className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      {label && <SliderOutput className={sliderOutput} />}
      <SliderTrack
        className={colorSliderTrack}
        style={({ defaultStyle }) =>
          alpha
            ? { ...defaultStyle, background: `${defaultStyle.background}, ${checkerboard}` }
            : defaultStyle
        }
      >
        <ColorThumb className={colorSliderThumb} />
      </SliderTrack>
    </AriaColorSlider>
  );
}

export type ColorWheelProps = Omit<AriaColorWheelProps, "outerRadius" | "innerRadius"> & {
  /** The wheel's outer radius in pixels; the ring is a fifth of it. */
  size?: number;
};

/** A hue ring. */
export function ColorWheel({ size = 80, className, ...props }: ColorWheelProps) {
  return (
    <AriaColorWheel
      {...props}
      outerRadius={size}
      innerRadius={size * 0.8}
      className={withClass(colorWheel, className)}
    >
      <ColorWheelTrack className={colorWheelTrack} />
      <ColorThumb className={colorThumb} />
    </AriaColorWheel>
  );
}

export type ColorFieldProps = AriaColorFieldProps & { label?: string };

/** A colour typed as hex, or one channel as a number. */
export function ColorField({ label, className, ...props }: ColorFieldProps) {
  return (
    <AriaColorField {...props} className={withClass(field(), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <Input className={input} />
    </AriaColorField>
  );
}

export function ColorSwatch({ className, ...props }: ColorSwatchProps) {
  return (
    <AriaColorSwatch
      {...props}
      className={withClass(colorSwatch, className)}
      style={({ color }) => ({
        background: `linear-gradient(${color.toString("css")}, ${color.toString("css")}), ${checkerboard}`,
      })}
    />
  );
}

export type ColorSwatchPickerProps = Omit<AriaColorSwatchPickerProps, "children"> & {
  /** The colours to offer, as CSS strings. */
  colors: string[];
};

/** A row of swatches to pick one from. */
export function ColorSwatchPicker({ colors, className, ...props }: ColorSwatchPickerProps) {
  return (
    <AriaColorSwatchPicker {...props} className={withClass(swatchPicker, className)}>
      {colors.map((color) => (
        <ColorSwatchPickerItem key={color} color={color} className={swatchPickerItem}>
          <ColorSwatch />
        </ColorSwatchPickerItem>
      ))}
    </AriaColorSwatchPicker>
  );
}

export type ColorPickerProps = Omit<AriaColorPickerProps, "children"> & {
  label?: string;
  /** Colours offered as swatches under the controls. */
  swatches?: string[];
  /** Whether the alpha channel can be edited. */
  hasAlpha?: boolean;
  /** The trigger's id, so a field's `<label htmlFor>` names it. */
  id?: string;
  /** The trigger's name when no `label` or field label names it. */
  "aria-label"?: string;
};

/**
 * A colour picker: a swatch that opens a popover with an area, hue and alpha
 * sliders, a hex field and swatches, all on the same colour.
 */
export function ColorPicker({
  label,
  swatches,
  hasAlpha = false,
  id,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerProps) {
  return (
    <AriaColorPicker {...props}>
      {({ color }: { color: Color }) => (
        <DialogTrigger>
          <AriaButton id={id} aria-label={ariaLabel} className={colorPickerTrigger}>
            <ColorSwatch />
            <span>{label ?? color.toString("hex")}</span>
          </AriaButton>
          <Popover placement="bottom start">
            <Dialog className={colorPickerPanel} aria-label={label ?? "Colour"}>
              <ColorArea colorSpace="hsb" xChannel="saturation" yChannel="brightness" />
              <ColorSlider colorSpace="hsb" channel="hue" />
              {hasAlpha && <ColorSlider channel="alpha" />}
              <ColorField aria-label="Hex" />
              {swatches && <ColorSwatchPicker colors={swatches} />}
            </Dialog>
          </Popover>
        </DialogTrigger>
      )}
    </AriaColorPicker>
  );
}
