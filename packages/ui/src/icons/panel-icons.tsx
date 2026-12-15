/**
 * A panel's icon, for an activity bar, an icon column of tabs or a folded panel's rail: line
 * drawings on a 16-unit grid, the size of the text around them (`1em`), in its colour.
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

/** A scene or a document's outline: rows nested under a root. */
export function HierarchyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="hierarchy">
      <path d="M3 3h10M5.5 8H13M5.5 13H13M3 3v10h2.5M3 8h2.5" />
    </svg>
  );
}
/** Search: a lens. */
export function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="search">
      <path d="M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.3 10.3l3.2 3.2" />
    </svg>
  );
}
/** A library of assets: four tiles. */
export function LibraryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="library">
      <path d="M3 2.5h4v4H3zM9 2.5h4v4H9zM3 9.5h4v4H3zM9 9.5h4v4H9z" />
    </svg>
  );
}
/** An inspector or settings: two sliders. */
export function InspectorIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="inspector">
      <path d="M3 5h10M3 11h10M6 3.5v3M10 9.5v3" />
    </svg>
  );
}
/** Properties: names on the left, their values on the right. */
export function PropertiesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="properties">
      <path d="M2.5 4h3M8 4h5.5M2.5 8h3M8 8h5.5M2.5 12h3M8 12h5.5" />
    </svg>
  );
}
/** A profiler or a measure over time: a line over a baseline. */
export function ProfilerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="profiler">
      <path d="M2 12.5h12M2.5 10l3-3.5 2.5 2 3-5 2.5 3" />
    </svg>
  );
}
/** A console or a log: a prompt and a line. */
export function ConsoleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="console">
      <path d="M3 4.5 6.5 8 3 11.5M8.5 11.5H13" />
    </svg>
  );
}
/** Help: a question mark in a circle. */
export function HelpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="help">
      <path d="M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z" />
      <path d="M6.3 6.4a1.8 1.8 0 1 1 2.5 1.7c-.5.2-.8.6-.8 1.1v.3" />
      <path d="M8 11.3v.01" />
    </svg>
  );
}
/** A check-up (a doctor's findings): a cross in a circle. */
export function DoctorIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props} data-icon="doctor">
      <path d="M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 5.5v5M5.5 8h5" />
    </svg>
  );
}
