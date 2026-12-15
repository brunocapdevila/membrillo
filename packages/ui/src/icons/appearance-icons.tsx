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

export function SystemModeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="mode-system">
      <rect x="1.5" y="2.5" width="13" height="8.5" rx="1.5" />
      <path d="M8 11v2.5M5.5 13.5h5" />
    </svg>
  );
}

export function LightModeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="mode-light">
      <circle cx="8" cy="8" r="2.8" />
      <path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9" />
    </svg>
  );
}

export function DarkModeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="mode-dark">
      <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" />
    </svg>
  );
}

const rows = (gap: number) => {
  const top = 8 - gap * 1.5;
  return [0, 1, 2, 3].map((index) => `M2.5 ${top + index * gap}h11`).join("");
};

export function CompactDensityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="density-compact">
      <path d={rows(2.6)} />
    </svg>
  );
}

export function RegularDensityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="density-regular">
      <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
    </svg>
  );
}

export function ComfortableDensityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="density-comfortable">
      <rect x="2.5" y="3" width="11" height="3.5" rx="1" />
      <rect x="2.5" y="9.5" width="11" height="3.5" rx="1" />
    </svg>
  );
}
