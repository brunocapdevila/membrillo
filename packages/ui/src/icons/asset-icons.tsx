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
/** Connected modules: a patch or another editable node graph. */
export function NodeGraphIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="node-graph">
      <path d="M6 4h2a2 2 0 0 1 2 2v2M6 12h2a2 2 0 0 0 2-2V8h1" />
      <rect x="1.5" y="1.5" width="4.5" height="4.5" rx="1.2" />
      <rect x="1.5" y="10" width="4.5" height="4.5" rx="1.2" />
      <rect x="11" y="5.5" width="3.5" height="5" rx="1.2" />
    </svg>
  );
}
/** Audio peaks: a recording, a sound as it was given. */
export function WaveformIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="waveform">
      <path d="M1.5 7v2M4 4.5v7M6.5 2v12M9 5.5v5M11.5 4v8M14 6.5v3" />
    </svg>
  );
}
/** Audio peaks between trim brackets: a sample, a region of a recording made playable. */
export function SampleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="sample">
      {/* The brackets: where it starts and ends in the recording. */}
      <path d="M3.5 2.5H1.5v11h2M12.5 2.5h2v11h-2" />
      <path d="M5.25 6.5v3M7.1 3.5v9M8.9 5.5v5M10.75 6.5v3" />
    </svg>
  );
}
/** Piano keys: an instrument, something to play. */
export function PianoKeysIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="piano-keys">
      <rect x="1.5" y="3" width="13" height="10" rx="1.2" />
      {/* The white keys' edges, below the black keys. */}
      <path d="M5.85 9.5V13M10.15 9.5V13" />
      {/* Two black keys, each a thick stroke from the top. */}
      <path d="M5.85 3.6v4.6M10.15 3.6v4.6" strokeWidth={2.6} strokeLinecap="butt" />
    </svg>
  );
}
