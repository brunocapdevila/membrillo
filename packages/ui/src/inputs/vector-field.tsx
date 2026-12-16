import {
  axisField,
  field,
  label as labelStyle,
  vectorAxes,
  type FieldVariants,
} from "@membrillo/design/styles/field";
import { useId, type ReactNode } from "react";
import { NumberField } from "./fields.tsx";

/**
 * The vector's label. Text also names the axes for assistive tech
 * ("Position X"); any other label needs `name` for that.
 */
export type VectorFieldLabel =
  | { label: string; name?: string }
  | { label: Exclude<ReactNode, string>; name: string };

export type VectorFieldProps = VectorFieldLabel & {
  value: number[];
  /** The new vector, and which axis was edited: with a mixed selection, set only that one. */
  onChange?: (value: number[], axis: number) => void;
  /** Axes whose values differ across a selection: shown empty, with "—". */
  mixed?: boolean[];
  /** The axes' names; X, Y, Z and W by default. */
  axes?: string[];
  step?: number;
  /** How far an arrow key moves an axis, with no grid (`NumberField`'s `nudge`). */
  nudge?: number;
  scrubStep?: number;
  minValue?: number;
  maxValue?: number;
  layout?: NonNullable<NonNullable<FieldVariants>["layout"]>;
  isDisabled?: boolean;
};

const defaultAxes = ["X", "Y", "Z", "W"];

/**
 * A vector: a number field an axis, each letter scrubbing its own axis, in
 * X's red, Y's green and Z's blue. An inspector's position, rotation, scale.
 */
export function VectorField({
  label,
  name = typeof label === "string" ? label : "",
  value,
  onChange,
  mixed,
  axes = defaultAxes,
  layout = "inline",
  ...numberProps
}: VectorFieldProps) {
  const id = useId();
  return (
    <div className={field({ layout })} role="group" aria-labelledby={id}>
      <span id={id} className={labelStyle}>
        {label}
      </span>
      <div className={vectorAxes}>
        {value.map((axis, i) => (
          <NumberField
            key={i}
            className={axisField}
            data-axis={i}
            label={axes[i] ?? String(i + 1)}
            aria-label={`${name} ${axes[i] ?? i + 1}`.trim()}
            value={mixed?.[i] ? NaN : axis}
            placeholder={mixed?.[i] ? "—" : undefined}
            onChange={(next) => {
              if (Number.isNaN(next)) return;
              const vector = [...value];
              vector[i] = next;
              onChange?.(vector, i);
            }}
            {...numberProps}
          />
        ))}
      </div>
    </div>
  );
}
