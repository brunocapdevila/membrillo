/**
 * The CSS grid each split of a dock is drawn with, pure: from it and what its nodes are given.
 *
 * Each split is a grid of its own, so its lines move alone; the splits marked `linked` in it are
 * drawn on its lines (`subgrid`), so one line is all of theirs. A split's children sit on its odd
 * tracks, its gaps between them. The browser sizes the tracks: nothing here reads an element.
 *
 * CSS blends a track with another only in like units: a fixed size goes to a strip, to nothing or
 * to the whole in lengths and percentages, a shared one in shares (`fr`), so each slides there.
 */
import {
  basisCss,
  type Basis,
  type Direction,
  type DockNode,
  linkedIn,
  type Split,
} from "./dock.ts";
import type { Rooms } from "./dock-rooms.ts";

/** The sizes a dock's own styles give: the gap between two panes, and a strip's thickness. */
export interface TrackSizes {
  gap: string;
  strip: string;
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/** A fixed size as a number to weigh against others': `rem` at their usual 16 pixels. */
const weightOf = (basis: Basis) => (typeof basis === "number" ? basis : parseFloat(basis) * 16);

const least = (most: string) => `minmax(0px, ${most})`;

/** A split's tracks: a child, a gap, a child… */
export function tracksOf(split: Split, rooms: Rooms, { gap, strip }: TrackSizes): string[] {
  const { children, sizes } = split;
  const roomOf = (child: DockNode) => rooms.get(child.id) ?? "open";
  const open = children.filter((child) => roomOf(child) === "open");
  const shares = open.filter((child) => child.basis === undefined);
  const shared = shares.reduce((sum, child) => sum + sizes[children.indexOf(child)]!, 0) || 1;
  const fixed = open.reduce((sum, { basis }) => sum + weightOf(basis ?? 0), 0) || 1;
  const track = (child: DockNode, i: number) => {
    const room = roomOf(child);
    const { basis } = child;
    if (basis === undefined) {
      if (room === "open") return least(`${round((sizes[i]! / shared) * 100)}fr`);
      return room === "strip" ? `minmax(${strip}, 0fr)` : least("0fr");
    }
    if (room !== "open") return least(room === "strip" ? strip : "0px");
    // With none to take what is left, the fixed ones fill the split, in proportion.
    if (shares.length === 0) return least(`${round((weightOf(basis) / fixed) * 100)}%`);
    return least(basisCss(basis));
  };
  const first = children.findIndex((child) => roomOf(child) !== "none");
  return children.flatMap((child, i) => {
    if (i === 0) return [track(child, i)];
    // A child with no room takes the gap before it along; the first in sight has none before it.
    return [i <= first || roomOf(child) === "none" ? "0px" : gap, track(child, i)];
  });
}

/**
 * The tracks of a split whose groups are parts of one page (a column of a `sections` dock): each
 * as tall as its content, from the top; those that do not fit scroll. A split takes the room left.
 */
export function partTracksOf(split: Split, rooms: Rooms): string[] {
  return split.children.flatMap((child, i) => {
    const room = rooms.get(child.id);
    const alone = split.children.every(
      (other) => other === child || rooms.get(other.id) === "none",
    );
    const most = room === "none" ? "0px" : child.kind === "split" || alone ? "1fr" : "auto";
    return [...(i > 0 ? ["0px"] : []), room === "strip" ? "auto" : least(most)];
  });
}

/** The tracks of a split squeezed into a strip: its parts share its length. */
export const squeezedTracksOf = (split: Split, { gap }: TrackSizes): string[] =>
  split.children.flatMap((_, i) => [...(i > 0 ? [gap] : []), least("1fr")]);

/** The splits drawn on `split`'s lines now: the linked ones, at rest while a pane of theirs is not open. */
export function sharingLines(split: Split, rooms: Rooms): Split[] {
  const open = (node: DockNode) => rooms.get(node.id) === "open";
  const linked = linkedIn(split);
  return linked.every((child) => open(child) && child.children.every(open)) ? linked : [];
}

/** The child whose line the gap after child `index` is: the nearest open before it, if one is after it too. */
export function movedBy(split: Split, rooms: Rooms, index: number): number | undefined {
  const open = (child: DockNode) => rooms.get(child.id) === "open";
  const before = split.children.findLastIndex((child, i) => i <= index && open(child));
  const after = split.children.some((child, i) => i > index && open(child));
  return before >= 0 && after ? before : undefined;
}

/** The parts of a split laid in one direction: its `grid-template`, and where each goes in it. */
export function gridOf(laid: Direction, main: string, lines: string) {
  const row = laid === "row";
  /** A place: the track along the split, and across it. */
  const at = (along: string, over: string) =>
    row ? { gridColumn: along, gridRow: over } : { gridRow: along, gridColumn: over };
  return {
    template: row
      ? { gridTemplateColumns: main, gridTemplateRows: lines }
      : { gridTemplateRows: main, gridTemplateColumns: lines },
    child: (i: number) => at(`${i * 2 + 1}`, "1 / -1"),
    /** The gap after child `i`. */
    gap: (i: number) => at(`${i * 2 + 2}`, "1 / -1"),
    /** Where the gap after child `i` meets the shared line after part `line`. */
    crossing: (i: number, line: number) => at(`${i * 2 + 2}`, `${line * 2 + 2}`),
  };
}
