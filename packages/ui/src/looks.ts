/**
 * How an object inspector, or a `Tree`, draws its nesting, each a choice of an app's
 * (an editor's settings, `inspector.*`) or of one inspector (@membrillo/inspector-object-react's
 * `look`). Data only: what a view draws, and the choices a setting offers.
 *
 * - `layout`: `threaded`, an object's mark sits on its parent's guide line and nothing comes
 *   before a label, so a level's labels line up (the top level has its line too); `markers`, a
 *   column of marks before every row, a value's and an object's, the object's line running down
 *   from its mark; `guides`, the mark before an object's title, a line down its body; `flat`, the
 *   mark before the title, no line.
 * - `node`: an object's mark, a `disc` (hollow folded, filled open) or a `chevron`.
 * - `leaf`: a value's mark where marks line up (threaded, markers): a `ghost` dot in the line's
 *   colour, a `dash`, or `none`.
 * - `guide`: a level's line, a `line` always, an `elbow` to each value from its parent's line, or
 *   only the hovered object's (`hover`).
 * - `roots`: the top-level objects `plain`, each a `box`, or headed by a `band`.
 */
export interface InspectorLook {
  layout: "threaded" | "markers" | "guides" | "flat";
  node: "disc" | "chevron";
  leaf: "ghost" | "dash" | "none";
  guide: "line" | "elbow" | "hover";
  roots: "plain" | "box" | "band";
}

/** Every choice of each setting, in the order a menu lists them. */
export const inspectorLooks = {
  layout: ["threaded", "markers", "guides", "flat"],
  node: ["disc", "chevron"],
  leaf: ["ghost", "dash", "none"],
  guide: ["line", "elbow", "hover"],
  roots: ["plain", "box", "band"],
} as const satisfies { [K in keyof InspectorLook]: readonly InspectorLook[K][] };

export const defaultInspectorLook: InspectorLook = {
  layout: "threaded",
  node: "disc",
  leaf: "ghost",
  guide: "line",
  roots: "plain",
};
