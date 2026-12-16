/**
 * The arrow keys of a number field with Shift held: ten steps at a time, as its
 * label's scrub goes ten times faster with Shift. Plain arrows, Page Up and
 * Down, Home and End are left to the field itself. (No finer Alt: a field
 * keeps its values on its step, and would round a tenth of one away.)
 */

export interface NumberKey {
  key: string;
  shiftKey: boolean;
}

export interface NumberRange {
  /** The field's step: what its own arrows go by. Default 1. */
  step?: number;
  minValue?: number;
  maxValue?: number;
}

/** The decimals `step` is written with: 0.25 two, 5 none. */
export const decimalsOf = (step: number) => {
  const [, fraction = ""] = String(step).split(".");
  const exponent = /e-(\d+)$/.exec(String(step));
  return exponent ? Number(exponent[1]) + fraction.replace(/e.*$/, "").length : fraction.length;
};

/**
 * The value `key` gives a field at `value`, or null for a key it leaves to the
 * field (no Shift, not an arrow up or down) or a step that is none (0, below,
 * not a number). Ten steps on, on the field's grid (its steps from its
 * minimum, or from 0), held to its range, never "-0".
 */
export function steppedValue(
  value: number,
  key: NumberKey,
  range: NumberRange = {},
): number | null {
  const direction = key.key === "ArrowUp" ? 1 : key.key === "ArrowDown" ? -1 : 0;
  const step = range.step ?? 1;
  if (direction === 0 || !key.shiftKey || !(step > 0) || !Number.isFinite(step)) return null;
  const from = Number.isNaN(value) ? 0 : value;
  const base = Number.isFinite(range.minValue) ? range.minValue! : 0;
  const snapped = base + Math.round((from + direction * step * 10 - base) / step) * step;
  const clamped = Math.min(
    range.maxValue ?? Infinity,
    Math.max(range.minValue ?? -Infinity, snapped),
  );
  return Number(clamped.toFixed(decimalsOf(step))) || 0;
}

/** The decimals a nudged value keeps of its own, beyond its nudge's: a 32-bit float's noise is past them. */
export const ownDecimals = 6;

/** The decimals a field at `value` shows and keeps, nudged by `nudge`: its own, or its nudge's when finer. */
export const nudgeDecimals = (value: number, nudge: number) =>
  Math.min(
    100,
    Math.max(
      decimalsOf(nudge),
      Number.isFinite(value) ? Math.min(decimalsOf(value), ownDecimals) : 0,
    ),
  );

/**
 * The value an arrow key moves a field at `value` to, `nudge` away (ten times as far with Shift, or
 * by Page Up and Page Down), or null for a key it leaves to the field. Not put on a grid: 0.055 nudged by 0.01 is 0.065.
 * Held to its range; from 0 with no number.
 */
export function nudgedValue(
  value: number,
  key: NumberKey,
  nudge: number,
  range: Omit<NumberRange, "step"> = {},
): number | null {
  const up = key.key === "ArrowUp" || key.key === "PageUp";
  const direction = up ? 1 : key.key === "ArrowDown" || key.key === "PageDown" ? -1 : 0;
  const times = key.shiftKey || key.key.startsWith("Page") ? 10 : 1;
  if (direction === 0 || !(nudge > 0) || !Number.isFinite(nudge)) return null;
  const from = Number.isNaN(value) ? 0 : value;
  const moved = from + direction * nudge * times;
  const held = Math.min(
    range.maxValue ?? Infinity,
    Math.max(range.minValue ?? -Infinity, Number(moved.toFixed(nudgeDecimals(from, nudge)))),
  );
  return held || 0;
}

/**
 * A field that takes only some values (`presets`, a snapping's steps: 15°, 45°, 90°): the next
 * one up (`direction` 1) or down (-1) from `value`, or null past the last. A value between two
 * goes to the one on that side.
 */
export function presetStep(
  value: number,
  direction: 1 | -1,
  presets: readonly number[],
): number | null {
  const sorted = [...presets].sort((a, b) => a - b);
  if (Number.isNaN(value)) return sorted[0] ?? null;
  const past = direction > 0 ? sorted.filter((p) => p > value) : sorted.filter((p) => p < value);
  return (direction > 0 ? past[0] : past.at(-1)) ?? null;
}

/** The preset nearest `value` (the smaller on a tie; the smallest for no number); `value` with none. */
export function nearestPreset(value: number, presets: readonly number[]): number {
  const sorted = [...presets].sort((a, b) => a - b);
  if (sorted.length === 0) return value;
  if (Number.isNaN(value)) return sorted[0]!;
  return sorted.reduce((best, p) => (Math.abs(p - value) < Math.abs(best - value) ? p : best));
}
