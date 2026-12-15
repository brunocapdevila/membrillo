/**
 * A panel's icon, for an activity bar, an icon column of tabs or a folded panel's rail: line
 * drawings on a 16-unit grid, the size of the text around them (`1em`), in its colour.
 */

import { lucide } from "./icon.tsx";

/** A scene or a document's outline: rows nested under a root. */
export const HierarchyIcon = lucide("list-tree", "hierarchy");

/** Search: a lens. */
export const SearchIcon = lucide("search", "search");

/** A library of assets: four tiles. */
export const LibraryIcon = lucide("layout-grid", "library");

/** An inspector or settings: two sliders. */
export const InspectorIcon = lucide("panel-right", "inspector");

/** Properties: names on the left, their values on the right. */
export const PropertiesIcon = lucide("sliders-horizontal", "properties");

/** A profiler or a measure over time: a line over a baseline. */
export const ProfilerIcon = lucide("chart-line", "profiler");

/** A console or a log: a prompt and a line. */
export const ConsoleIcon = lucide("square-terminal", "console");

/** Help: a question mark in a circle. */
export const HelpIcon = lucide("circle-question-mark", "help");

/** A check-up (a doctor's findings): a cross in a circle. */
export const DoctorIcon = lucide("stethoscope", "doctor");
