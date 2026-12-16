/**
 * A message's icon, by how it weighs: a problem, a warning, information, and
 * the fix that answers one. Line drawings on a 16-unit grid like the panel
 * icons, the size of the text around them (`1em`), in its colour: the caller
 * gives the tone its colour (danger, warning, muted, accent).
 */

import { lucide } from "./icon.tsx";

/** A problem (it won't work, or it breaks): a circle barred. */
export const ProblemIcon = lucide("circle-x", "problem");

/** A warning (it works, not as one would think): a triangle with a mark. */
export const WarningIcon = lucide("triangle-exclamation-point", "warning");

/** Information: an i in a circle. */
export const InfoIcon = lucide("info", "info");

/** What to do about it: a wrench. */
export const FixIcon = lucide("wrench", "fix");
