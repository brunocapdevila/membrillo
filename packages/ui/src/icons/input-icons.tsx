import type { SVGProps } from "react";
import { lucide } from "./icon.tsx";
import { iconStroke } from "./stroke.ts";

const base = {
  viewBox: "0 0 16 16",
  width: "1em",
  height: "1em",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: iconStroke,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

/** A computer keyboard: its case, two rows of keys and the space bar. Notes from the computer keys. */
export const ComputerKeysIcon = lucide("keyboard", "computer-keys");

/** Pads: a grid of square pads, three by two. A pad layout, a pad controller. */
export const PadsIcon = lucide("grid-2x2", "pads");

/** Off: a circle struck through. No input, nothing chosen. */
export const OffIcon = lucide("ban", "off");

/**
 * MIDI: the round five-pin DIN socket of the MIDI standard, its pins on the
 * upper arc and its key at the bottom. MIDI devices, MIDI input.
 */
export function MidiIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="midi">
      <circle cx="8" cy="8" r="6.5" />
      {/* The key: the notch at the bottom of the socket. */}
      <path d="M6.9 14.4v-1.5h2.2v1.5" />
      {/* Five pins on the upper arc, each a dot of the stroke. */}
      <path d="M4.3 8.4h.01M5.4 5.6h.01M8 4.5h.01M10.6 5.6h.01M11.7 8.4h.01" strokeWidth={1.9} />
    </svg>
  );
}
