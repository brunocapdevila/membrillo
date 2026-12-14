/**
 * A knob's maths, apart from its drawing: where a value sits on its arc, and
 * the value a drag or a key gives. Pure functions.
 */

export interface KnobRange {
  min: number;
  max: number;
  /** What values snap to; 0 or less: none. */
  step: number;
}

/** The arc a knob turns through, in degrees: from 135° (bottom left) round to 405°. */
export const sweep = { from: 135, to: 405 } as const;

const clamp = (value: number, { min, max }: KnobRange) => Math.min(max, Math.max(min, value));

/** `value` within the range, snapped to its step (counted from `min`). */
export function snap(value: number, range: KnobRange): number {
  const clamped = clamp(value, range);
  if (!(range.step > 0)) return clamped;
  const steps = Math.round((clamped - range.min) / range.step);
  // Rounded to the step's own digits: no 0.30000000000000004.
  return clamp(Number((range.min + steps * range.step).toFixed(10)), range);
}

/** Where `value` sits along the range, 0 at its min to 1 at its max. */
export const fraction = (value: number, { min, max }: KnobRange) =>
  max === min ? 0 : (clamp(value, { min, max, step: 0 }) - min) / (max - min);

/** The angle the knob points at for `value`, in degrees along `sweep`. */
export const angleOf = (value: number, range: KnobRange) =>
  sweep.from + fraction(value, range) * (sweep.to - sweep.from);

/** How far a drag of one pixel turns the knob: the whole range over 200 px. */
export const pixelsForRange = 200;

/**
 * The value a vertical drag gives, from where it started: up turns it up.
 * `fine` (shift held) moves ten times less, as audio software does.
 */
export function dragged(start: number, deltaY: number, range: KnobRange, fine = false): number {
  const per = (range.max - range.min) / pixelsForRange / (fine ? 10 : 1);
  return snap(start - deltaY * per, range);
}

/** A key's change: arrows a step, Page keys ten, Home and End the ends; null for others. */
export function keyed(key: string, value: number, range: KnobRange): number | null {
  const step = range.step > 0 ? range.step : (range.max - range.min) / 100;
  const by: Record<string, number> = {
    ArrowUp: step,
    ArrowRight: step,
    ArrowDown: -step,
    ArrowLeft: -step,
    PageUp: step * 10,
    PageDown: -step * 10,
  };
  if (key === "Home") return range.min;
  if (key === "End") return range.max;
  return key in by ? snap(value + by[key]!, range) : null;
}

/** A point on the knob's circle (centre 50, 50 in a 100 box) at `angle` degrees. */
export function pointAt(angle: number, radius: number): { x: number; y: number } {
  const radians = (angle * Math.PI) / 180;
  return { x: 50 + radius * Math.cos(radians), y: 50 + radius * Math.sin(radians) };
}

/** An SVG arc along the circle of `radius`, from angle `from` to `to` (clockwise). */
export function arc(from: number, to: number, radius: number): string {
  const start = pointAt(from, radius);
  const end = pointAt(to, radius);
  const large = to - from > 180 ? 1 : 0;
  const f = (n: number) => Number(n.toFixed(3));
  return `M ${f(start.x)} ${f(start.y)} A ${radius} ${radius} 0 ${large} 1 ${f(end.x)} ${f(end.y)}`;
}

/** One thing moving a knob besides the hand, as a fraction of its travel: how far, and whether around its value or one way. */
export interface KnobModulation {
  /** -1 to 1: the share of its travel it moves at full swing (negative: the other way). */
  amount: number;
  /** `bipolar` swings around the value (an LFO), `unipolar` pushes one way from it (an envelope). */
  polarity: "bipolar" | "unipolar";
}

/** The least and the most a knob at `at` (0 to 1 of its travel) reaches with `modulations` added up, held inside 0 to 1. */
export function reach(at: number, modulations: readonly KnobModulation[]): [number, number] {
  let low = at;
  let high = at;
  for (const { amount, polarity } of modulations) {
    if (polarity === "bipolar") {
      low -= Math.abs(amount);
      high += Math.abs(amount);
    } else if (amount < 0) low += amount;
    else high += amount;
  }
  return [Math.max(0, low), Math.min(1, high)];
}

/** A drag of a modulation's amount: up more, down less, its travel in `pixelsForRange` (fine: ten times that), held to ±1. */
export const draggedAmount = (start: number, deltaY: number, fine = false): number =>
  Math.max(-1, Math.min(1, start - deltaY / pixelsForRange / (fine ? 10 : 1)));
