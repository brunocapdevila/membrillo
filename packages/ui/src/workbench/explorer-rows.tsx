/**
 * The explorer's entries drawn only where they are seen: a filter's first letter finds hundreds,
 * and drawing each of them before the letter shows held the page for a second or more. Each view
 * keeps its look; react-aria's Virtualizer places what is near the part scrolled to, and follows
 * the explorer's own scroller (`data-explorer-content`), which stays the one that scrolls.
 */
import { type ReactNode, type RefObject, useLayoutEffect, useState } from "react";
import {
  type DropTarget,
  GridLayout,
  type Key,
  type Layout,
  ListLayout,
  Rect,
  Size,
  TableLayout,
  Virtualizer,
} from "react-aria-components";

/** Where an entry is among the entries, drawn or not; nothing when it is not among them. */
export type RowPlace = (key: Key) => { top: number; bottom: number } | undefined;

/**
 * How tall an entry not drawn yet is taken to be: as the first ones measured are, on average. Settled
 * by them, not by each one after: what is above the place scrolled to is mostly not measured, and
 * would move under the person at every change. Asked again of other entries, or in another width.
 */
class Estimate {
  height: number;
  #heights = new Map<Key, number>();
  #settled = false;
  constructor(height: number) {
    this.height = height;
  }
  measured(entry: Key, height: number) {
    // Measured while hidden (a closed panel), it is 0 tall, which says nothing.
    if (!this.#settled && height > 0)
      this.#heights.set(entry, Math.max(height, this.#heights.get(entry) ?? 0));
  }
  /** Taken from what was measured since it was `renewed`, when something was. */
  settle(renewed: boolean) {
    if (this.#heights.size > 0) {
      const all = [...this.#heights.values()];
      this.height = all.reduce((sum, one) => sum + one, 0) / all.length;
      this.#heights.clear();
      this.#settled = true;
    }
    if (renewed) this.#settled = false;
    return this.height;
  }
}

/**
 * What a drop at a place of the entries' own box is on: the entry there, whole. Theirs to say, not
 * the layouts': those add how far the box is scrolled, which the place holds already (it is the
 * explorer that scrolls, round the box), and look between entries, where nothing is dropped here.
 */
function entryAt(layout: Layout<object>, x: number, y: number): DropTarget {
  const point = new Rect(x, y, 1, 1);
  const entry = layout
    .getVisibleLayoutInfos(point)
    .find(({ type, rect }) => (type === "item" || type === "row") && rect.intersects(point));
  return entry ? { type: "item", key: entry.key, dropPosition: "on" } : { type: "root" };
}

/** A tree's rows are one height, the density's: 22 px in the stock theme. */
class TreeRowsLayout extends ListLayout<object> {
  #estimate = new Estimate(22);
  #of: unknown;
  override updateItemSize(key: Key, size: Size) {
    this.#estimate.measured(key, size.height);
    return super.updateItemSize(key, size);
  }
  override update(context: Parameters<ListLayout<object>["update"]>[0]) {
    const { collection } = this.virtualizer!;
    this.estimatedRowSize = this.#estimate.settle(
      context.sizeChanged === true || this.#of !== collection,
    );
    this.#of = collection;
    super.update(context);
  }
  override getDropTargetFromPoint(x: number, y: number): DropTarget {
    return entryAt(this, x, y);
  }
}

/** A list's rows: 28 px, taller with a description. */
class ListRowsLayout extends TableLayout<object> {
  #estimate = new Estimate(28);
  #of: unknown;
  override updateItemSize(key: Key, size: Size) {
    const cell = this.virtualizer?.collection.getItem(key);
    // A row is as tall as its tallest cell; a kind's heading, one cell across, is no row.
    if (cell?.type === "cell" && cell.parentKey != null && (cell.props?.colSpan ?? 1) === 1)
      this.#estimate.measured(cell.parentKey, size.height);
    return super.updateItemSize(key, size);
  }
  override update(context: Parameters<TableLayout<object>["update"]>[0]) {
    const { collection } = this.virtualizer!;
    this.estimatedRowSize = this.#estimate.settle(
      context.sizeChanged === true || this.#of !== collection,
    );
    this.#of = collection;
    super.update(context);
  }
  override getDropTargetFromPoint(x: number, y: number): DropTarget {
    return entryAt(this, x, y);
  }
  /** The header scrolls away with its rows, as a table's does; the layout would keep it. */
  protected override buildTableHeader(): ReturnType<TableLayout<object>["buildTableHeader"]> {
    const header = super.buildTableHeader();
    header.layoutInfo.isSticky = false;
    return header;
  }
}

/** As narrow as a tile goes (4.5rem), and as tall as one is then, till one is measured. */
const tile = new Size(72, 86);

/** Tiles are as tall as their width and their words make them. */
class TilesLayout extends GridLayout<object> {
  #estimate = new Estimate(tile.height);
  #of: unknown;
  override updateItemSize(key: Key, size: Size) {
    this.#estimate.measured(key, size.height);
    return super.updateItemSize(key, size);
  }
  override update(context: Parameters<GridLayout<object>["update"]>[0]) {
    const { collection } = this.virtualizer!;
    const height = this.#estimate.settle(context.sizeChanged === true || this.#of !== collection);
    this.#of = collection;
    // The layout keeps what it once took a tile for: told again for those not measured.
    for (const key of collection.getKeys()) {
      const info = this.getLayoutInfo(key);
      if (info?.estimatedSize) info.rect.height = height;
    }
    super.update({
      ...context,
      layoutOptions: {
        minItemSize: new Size(tile.width, height),
        maxItemSize: new Size(Infinity, height),
        minSpace: new Size(0, 0),
      },
    });
  }
  override getDropTargetFromPoint(x: number, y: number): DropTarget {
    const mirrored = this.direction === "rtl" && this.numColumns > 1;
    return entryAt(this, mirrored ? this.getContentSize().width - x : x, y);
  }
}

const layouts: Record<
  "tree" | "list" | "grid",
  () => TreeRowsLayout | ListRowsLayout | TilesLayout
> = {
  tree: () => new TreeRowsLayout(),
  list: () => new ListRowsLayout({ estimatedHeadingHeight: 24 }),
  grid: () => new TilesLayout(),
};

/** A view's collection (its `children`), only what is in sight of it drawn (another view is another one: give it a `key`); `placeOf` is given where each entry is. */
export function ExplorerRows({
  view,
  placeOf,
  children,
}: {
  view: keyof typeof layouts;
  placeOf: RefObject<RowPlace | undefined>;
  children: ReactNode;
}) {
  const [layout] = useState<TreeRowsLayout | ListRowsLayout | TilesLayout>(layouts[view]);
  useLayoutEffect(() => {
    placeOf.current = (key) => {
      const rect = layout.getLayoutInfo(key)?.rect;
      return rect && { top: rect.y, bottom: rect.maxY };
    };
    return () => {
      placeOf.current = undefined;
    };
  }, [layout, placeOf]);
  return <Virtualizer layout={layout}>{children}</Virtualizer>;
}

/** How many frames an entry far off is looked for: each brings what is around it closer to measured. */
const tries = 8;

/**
 * Scrolls `content` until the entry of `key` is in sight, then calls `then` with it: at once where
 * it is drawn; else its place is gone to, and it is drawn there a frame later.
 */
export function showRow(
  content: HTMLElement | null,
  key: string,
  placeOf: RowPlace | undefined,
  then?: (row: HTMLElement) => void,
  left = tries,
) {
  if (!content?.isConnected) return;
  const row = content.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
  if (row) {
    row.scrollIntoView({ block: "nearest" });
    then?.(row);
    return;
  }
  const place = placeOf?.(key);
  if (left === 0) return;
  // No place yet: its entries come a draw later.
  if (!place) {
    requestAnimationFrame(() => showRow(content, key, placeOf, then, left - 1));
    return;
  }
  if (place.top < content.scrollTop) content.scrollTop = place.top;
  else content.scrollTop = place.bottom - content.clientHeight / 2;
  requestAnimationFrame(() => showRow(content, key, placeOf, then, left - 1));
}
