/**
 * A dock's starting layout, written in two parts: the rig, its lines and the names of its areas,
 * in the syntax of CSS's `grid-template`; and the contents, the panels that start in each area.
 * `layoutFrom` makes the one `Layout` of them that the dock then changes and keeps.
 */
import {
  type Basis,
  type Direction,
  type DockNode,
  type Layout,
  normalise,
  split,
  tabs,
} from "./dock.ts";

export interface Rig {
  /**
   * The areas as `grid-template` writes them, a string a row with its height after it, then the
   * columns' widths after a `/`: `"left main" 1fr "left bottom" 12rem / 16rem 1fr`. A size is in
   * `fr` (a share of what is left), `rem` or `px`; one left out is `1fr`.
   *
   * The lines of one template are shared: where two columns are cut at the same height, the line
   * moves both. An area with a rig of its own (`areas`) has lines of its own.
   */
  template: string;
  /** Areas divided further, by name. */
  areas?: Readonly<Record<string, Rig>>;
}

/** The panels that start in each area, in tab order, the first one shown: flat, however the rig is nested. */
export type RigContents = Readonly<Record<string, readonly string[]>>;

interface Size {
  value: number;
  unit: "fr" | "rem" | "px";
}

/** The cells of a template from one line to another, both ways. */
interface Span {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface Picture {
  rows: readonly (readonly string[])[];
  heights: readonly Size[];
  widths: readonly Size[];
}

const wrong = (said: string) => new Error(`layoutFrom: ${said}`);

function sizeOf(text: string): Size {
  const found = /^(\d*\.?\d+)(fr|rem|px)$/.exec(text);
  if (!found || Number(found[1]) === 0)
    throw wrong(`"${text}" is not a size: use fr, rem or px, as in 1fr or 16rem`);
  return { value: Number(found[1]), unit: found[2] as Size["unit"] };
}

const one: Size = { value: 1, unit: "fr" };

function pictureOf(template: string): Picture {
  const words: string[] = template.match(/"[^"]*"|'[^']*'|\/|[^\s"'/]+/g) ?? [];
  const slash = words.indexOf("/");
  const rows: string[][] = [];
  const heights: Size[] = [];
  for (const word of slash < 0 ? words : words.slice(0, slash)) {
    if (/^["']/.test(word)) {
      rows.push(word.slice(1, -1).trim().split(/\s+/).filter(Boolean));
      heights.push(one);
    } else if (heights.length === 0 || heights.at(-1) !== one) {
      throw wrong(`the size ${word} follows no row`);
    } else heights[heights.length - 1] = sizeOf(word);
  }
  const across = rows[0]?.length ?? 0;
  if (across === 0) throw wrong("the template names no area");
  if (rows.some((row) => row.length !== across))
    throw wrong(`the template's rows name ${rows.map((row) => row.length).join(" and ")} areas`);
  const widths = slash < 0 ? rows[0]!.map(() => one) : words.slice(slash + 1).map(sizeOf);
  if (widths.length !== across)
    throw wrong(`${across} columns are named and ${widths.length} widths given`);
  return { rows, heights, widths };
}

/** The areas in `span`, in reading order; each is a rectangle. */
function areasIn({ rows }: Picture, { top, bottom, left, right }: Span): string[] {
  return [...new Set(rows.slice(top, bottom).flatMap((row) => row.slice(left, right)))];
}

function checkRectangles(picture: Picture, whole: Span) {
  for (const name of areasIn(picture, whole)) {
    const at = picture.rows.flatMap((row, y) =>
      row.flatMap((cell, x) => (cell === name ? [{ x, y }] : [])),
    );
    const xs = at.map(({ x }) => x);
    const ys = at.map(({ y }) => y);
    const wide = Math.max(...xs) - Math.min(...xs) + 1;
    const high = Math.max(...ys) - Math.min(...ys) + 1;
    if (wide * high !== at.length) throw wrong(`the area "${name}" is not a rectangle`);
  }
}

/** The lines that cross `span` from side to side, cutting no area: a row's are upright. */
function cutsIn({ rows }: Picture, span: Span, direction: Direction): number[] {
  const { top, bottom, left, right } = span;
  const [from, to] = direction === "row" ? [left, right] : [top, bottom];
  const crosses = (line: number) =>
    direction === "row"
      ? rows.slice(top, bottom).every((row) => row[line - 1] !== row[line])
      : rows[line]!.slice(left, right).every((name, x) => name !== rows[line - 1]![left + x]);
  return Array.from({ length: to - from - 1 }, (_, i) => from + 1 + i).filter(crosses);
}

/** The parts of `span` between `cuts`. */
function partsOf(span: Span, direction: Direction, cuts: readonly number[]): Span[] {
  const [from, to] = direction === "row" ? [span.left, span.right] : [span.top, span.bottom];
  const lines = [from, ...cuts, to];
  return lines
    .slice(1)
    .map((end, i) =>
      direction === "row"
        ? { ...span, left: lines[i]!, right: end }
        : { ...span, top: lines[i]!, bottom: end },
    );
}

/** The size of a part over several tracks: the sum, when they can be added. */
function sumOf(sizes: readonly Size[], areas: readonly string[]): Size {
  const { unit } = sizes[0]!;
  if (sizes.some((size) => size.unit !== unit))
    throw wrong(
      `"${areas.join(" ")}" covers sizes of different units: give it a rig of its own in areas`,
    );
  return { value: sizes.reduce((sum, { value }) => sum + value, 0), unit };
}

const basisOf = ({ value, unit }: Size): Basis | undefined => {
  if (unit === "fr") return undefined;
  return unit === "px" ? value : `${value}rem`;
};

const across = (direction: Direction): Direction => (direction === "row" ? "column" : "row");

/**
 * Whether parts side by side are cut at the same lines, so that one line moves them all. Cut at
 * some of the same lines and not others, they cannot be: which follows which is the app's to say.
 */
function sharesLines(picture: Picture, parts: readonly Span[], direction: Direction): boolean {
  const cut = parts
    .map((part) => ({ part, cuts: cutsIn(picture, part, direction) }))
    .filter(({ cuts }) => cuts.length > 0);
  const [first, ...others] = cut;
  if (!first) return false;
  const same = others.filter(({ cuts }) => cuts.join() === first.cuts.join());
  if (others.length > 0 && same.length === others.length) return true;
  const lines = cut.flatMap(({ cuts }) => cuts);
  if (new Set(lines).size === lines.length) return false;
  const named = cut.map(({ part }) => `"${areasIn(picture, part).join(" ")}"`);
  throw wrong(
    `${named.join(" and ")} share some of their lines and not others: give each a rig of its own in areas`,
  );
}

/** The layout a rig makes of its contents. Throws, saying what, where the two do not fit. */
export function layoutFrom(rig: Rig, contents: RigContents): Layout {
  const filled = new Set<string>();
  const named = new Set<string>();

  const areaOf = (name: string, rigs: Rig["areas"]): DockNode => {
    if (named.has(name)) throw wrong(`two areas are called "${name}"`);
    named.add(name);
    const inner = rigs?.[name];
    if (inner) {
      if (contents[name])
        throw wrong(`the area "${name}" is divided: put its panels in the areas inside it`);
      return { ...nodeOf(inner), id: name };
    }
    const panels = contents[name] ?? [];
    for (const panel of panels) {
      if (filled.has(panel)) throw wrong(`the panel "${panel}" is in two places`);
      filled.add(panel);
    }
    return tabs(name, [...panels]);
  };

  const nodeOf = ({ template, areas }: Rig): DockNode => {
    const picture = pictureOf(template);
    const whole = { top: 0, left: 0, bottom: picture.rows.length, right: picture.widths.length };
    checkRectangles(picture, whole);
    const unknown = Object.keys(areas ?? {}).find(
      (name) => !areasIn(picture, whole).includes(name),
    );
    if (unknown !== undefined) throw wrong(`the template has no area "${unknown}"`);

    const cut = (span: Span): DockNode => {
      const names = areasIn(picture, span);
      if (names.length === 1) return areaOf(names[0]!, areas);
      const upright = cutsIn(picture, span, "row");
      const direction: Direction = upright.length > 0 ? "row" : "column";
      const cuts = upright.length > 0 ? upright : cutsIn(picture, span, "column");
      if (cuts.length === 0)
        throw wrong(
          `no straight line divides "${names.join(" ")}": a dock is made of rows and columns`,
        );
      const parts = partsOf(span, direction, cuts);
      const linked = sharesLines(picture, parts, across(direction));
      const sizes = parts.map((part) => {
        const tracks =
          direction === "row"
            ? picture.widths.slice(part.left, part.right)
            : picture.heights.slice(part.top, part.bottom);
        return sumOf(tracks, areasIn(picture, part));
      });
      const children = parts.map((part, i) => {
        const basis = basisOf(sizes[i]!);
        const node = cut(part);
        return {
          ...node,
          ...(basis !== undefined && { basis }),
          ...(linked &&
            node.kind === "split" &&
            node.id !== areasIn(picture, part)[0] && { linked }),
        };
      });
      const shares = sizes.map(({ value, unit }) => (unit === "fr" ? value : 0));
      return split(names.join("+"), direction, children, shares);
    };
    return cut(whole);
  };

  const root = nodeOf(rig);
  const lost = Object.keys(contents).find((name) => !named.has(name));
  if (lost !== undefined) throw wrong(`the rig has no area "${lost}"`);
  // An area with no panel is not there: what is beside it takes its room.
  return { root: normalise(root), floating: [] };
}
