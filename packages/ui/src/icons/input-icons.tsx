import type { SVGProps } from "react";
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

/** A computer keyboard: its case, two rows of keys and the space bar. Notes from the computer keys. */
export function ComputerKeysIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="computer-keys">
      <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" />
      <path d="M4 6.5h.01M6.7 6.5h.01M9.3 6.5h.01M12 6.5h.01M4 8.5h.01M12 8.5h.01M6 10.5h4" />
    </svg>
  );
}

/** Pads: a grid of square pads, three by two. A pad layout, a pad controller. */
export function PadsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="pads">
      <rect x="1.5" y="3" width="3.6" height="4.2" rx="0.9" />
      <rect x="6.2" y="3" width="3.6" height="4.2" rx="0.9" />
      <rect x="10.9" y="3" width="3.6" height="4.2" rx="0.9" />
      <rect x="1.5" y="8.8" width="3.6" height="4.2" rx="0.9" />
      <rect x="6.2" y="8.8" width="3.6" height="4.2" rx="0.9" />
      <rect x="10.9" y="8.8" width="3.6" height="4.2" rx="0.9" />
    </svg>
  );
}

/** Off: a circle struck through. No input, nothing chosen. */
export function OffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="off">
      <circle cx="8" cy="8" r="6" />
      <path d="M3.8 12.2l8.4-8.4" />
    </svg>
  );
}
