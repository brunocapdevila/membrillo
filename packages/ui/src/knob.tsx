import {
  knob,
  knobCap,
  knobCompact,
  knobDial,
  knobFill,
  knobLabel,
  knobPointer,
  knobSizes,
  knobTrack,
  knobValue,
} from "membrillo-design/styles/knob";
import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
} from "react";
import {
  angleOf,
  arc,
  dragged,
  keyed,
  type KnobRange,
  pointAt,
  snap,
  sweep,
} from "./knob-model.ts";

export interface KnobProps {
  /** What it sets, under it (and its accessible name). */
  label: ReactNode;
  /** Its accessible name when the label is not text. */
  "aria-label"?: string;
  value: number;
  onChange: (value: number) => void;
  minValue?: number;
  maxValue?: number;
  /** What values snap to; 0: none. */
  step?: number;
  /** Where a double click puts it back. */
  defaultValue?: number;
  /** Drawn from the middle (a pan, a detune), not from its min. */
  bipolar?: boolean;
  /** Its value as text, under it and for assistive tech. */
  format?: (value: number) => string;
  size?: keyof typeof knobSizes;
  /**
   * `stack`: its value, then its label, under it. `compact`: one line under
   * it, its label, its value in its place while it is hovered, focused or
   * turned (a row of many knobs, a line shorter).
   */
  layout?: "stack" | "compact";
  isDisabled?: boolean;
  className?: string;
}

/** Keys that only change another's meaning (or a drag's). */
const modifiers = new Set(["Shift", "Alt", "Control", "Meta"]);
/**
 * A rotary knob, a synth's: dragged up or down (shift for fine), turned by
 * the arrow and Page keys, Home and End, put back by a double click. Its arc
 * fills from its min, or from its middle when `bipolar`. An ARIA slider.
 */
/** A knob's props with their defaults filled in (an `undefined` given is a default too). */
const withDefaults = (props: KnobProps) => ({
  ...props,
  minValue: props.minValue ?? 0,
  maxValue: props.maxValue ?? 1,
  step: props.step ?? 0,
  bipolar: props.bipolar ?? false,
  format: props.format ?? ((v: number) => String(Number(v.toFixed(2)))),
  size: props.size ?? "md",
  isDisabled: props.isDisabled ?? false,
});

/** The dial's ARIA slider: named by its label (or `aria-label`), its value as text. */
function dialAttributes(knobProps: ReturnType<typeof withDefaults>, labelId: string) {
  const { minValue, maxValue, value, format, isDisabled } = knobProps;
  const named = knobProps["aria-label"];
  return {
    role: "slider",
    tabIndex: isDisabled ? -1 : 0,
    "aria-labelledby": named ? undefined : labelId,
    "aria-label": named,
    "aria-valuemin": minValue,
    "aria-valuemax": maxValue,
    "aria-valuenow": value,
    "aria-valuetext": format(value),
    "aria-disabled": isDisabled || undefined,
  };
}

export function Knob(props: KnobProps) {
  const knobProps = withDefaults(props);
  const { value, onChange, minValue, maxValue, step, defaultValue, isDisabled } = knobProps;
  const range = { min: minValue, max: maxValue, step };
  const labelId = useId();
  const gestures = useKnobGestures(value, range, onChange, defaultValue);
  const classes = [
    knob,
    knobSizes[knobProps.size],
    props.layout === "compact" && knobCompact,
    props.className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classes} data-disabled={isDisabled || undefined}>
      <div
        className={knobDial}
        {...dialAttributes(knobProps, labelId)}
        {...(isDisabled ? {} : gestures)}
      >
        <KnobFace angle={angleOf(value, range)} bipolar={knobProps.bipolar} />
      </div>
      <span className={knobValue}>{knobProps.format(value)}</span>
      <span id={labelId} className={knobLabel}>
        {props.label}
      </span>
    </div>
  );
}

/** What turns a knob: a vertical drag (shift for fine), its keys, a double click back. */
function useKnobGestures(
  value: number,
  range: KnobRange,
  onChange: (value: number) => void,
  defaultValue: number | undefined,
) {
  const drag = useRef<{ y: number; value: number; before: Element | null } | null>(null);
  const set = (next: number) => next !== value && onChange(next);
  // A turn by the pointer done: focus goes back where it was, so keys pressed after (arrows, Home)
  // reach what had them, never this knob turned again unseen. The keyboard's own focus stays.
  const end = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    drag.current = null;
    // Focused before the press (the keyboard's, Tab): it keeps it.
    if (!from || from.before === event.currentTarget) return;
    if (document.activeElement !== event.currentTarget) return;
    event.currentTarget.blur();
    if (from.before instanceof HTMLElement && from.before.isConnected)
      from.before.focus({ preventScroll: true });
  };
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      // Focused while turned (its ring left to the keyboard: `data-pointer`), given back once let go.
      const before = document.activeElement;
      event.currentTarget.dataset.pointer = "";
      event.currentTarget.focus();
      drag.current = { y: event.clientY, value, before };
      event.preventDefault();
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const from = drag.current;
      if (!from) return;
      // No button held: its release went elsewhere (another window, the capture lost). The drag is over.
      if (event.buttons === 0) return end(event);
      set(dragged(from.value, event.clientY - from.y, range, event.shiftKey));
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
    onBlur(event: FocusEvent<HTMLDivElement>) {
      delete event.currentTarget.dataset.pointer;
    },
    onDoubleClick() {
      if (defaultValue !== undefined) set(snap(defaultValue, range));
    },
    onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      // A key that does something shows the ring again; a modifier alone (Shift, a fine drag's) doesn't.
      if (!modifiers.has(event.key)) delete event.currentTarget.dataset.pointer;
      const next = keyed(event.key, value, range);
      if (next === null) return;
      event.preventDefault();
      set(next);
    },
  };
}

/** The dial drawn: its arc, filled from its min (or middle) to `angle`, and its cap's pointer. */
function KnobFace({ angle, bipolar }: { angle: number; bipolar: boolean }) {
  const origin = bipolar ? (sweep.from + sweep.to) / 2 : sweep.from;
  const [from, to] = angle < origin ? [angle, origin] : [origin, angle];
  const tip = pointAt(angle, 30);
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <path className={knobTrack} d={arc(sweep.from, sweep.to, 40)} />
      {to - from > 0.5 && <path className={knobFill} d={arc(from, to, 40)} />}
      <circle className={knobCap} cx={50} cy={50} r={28} />
      <line
        className={knobPointer}
        x1={50 + (tip.x - 50) * 0.35}
        y1={50 + (tip.y - 50) * 0.35}
        x2={tip.x}
        y2={tip.y}
      />
    </svg>
  );
}
