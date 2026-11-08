import type { SVGProps } from "react";
const base = {
  viewBox: "0 0 16 16",
  width: "1em",
  height: "1em",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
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
/** Audio peaks: an editable sample or audio source. */
export function WaveformIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="waveform">
      <path d="M1.5 7v2M4 4.5v7M6.5 2v12M9 5.5v5M11.5 4v8M14 6.5v3" />
    </svg>
  );
}
