/**
 * A message's icon, by how it weighs: a problem, a warning, information, and
 * the fix that answers one. Line drawings on a 16-unit grid like the panel
 * icons, the size of the text around them (`1em`), in its colour: the caller
 * gives the tone its colour (danger, warning, muted, accent).
 */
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

/** A problem (it won't work, or it breaks): a circle barred. */
export function ProblemIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="problem">
      <path d="M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM4.1 11.9l7.8-7.8" />
    </svg>
  );
}

/** A warning (it works, not as one would think): a triangle with a mark. */
export function WarningIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="warning">
      <path d="M8 2.2 14.2 13H1.8zM8 6.5v3M8 11.3v.01" />
    </svg>
  );
}

/** Information: an i in a circle. */
export function InfoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="info">
      <path d="M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 7.5v3.5M8 5v.01" />
    </svg>
  );
}

/** What to do about it: a wrench. */
export function FixIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="fix">
      <path d="M9.8 2.6a3.2 3.2 0 0 0-3.3 4.3L2.6 10.8a1.4 1.4 0 0 0 2 2l3.9-3.9a3.2 3.2 0 0 0 4.3-3.3l-1.9 1.9-1.8-.4-.4-1.8z" />
    </svg>
  );
}
