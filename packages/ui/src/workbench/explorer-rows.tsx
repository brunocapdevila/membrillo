/**
 * The explorer's entries drawn only where they are seen: a filter's first letter finds hundreds,
 * and drawing each of them before the letter shows held the page for a second or more. Each view
 * keeps its look; react-aria's Virtualizer places what is near the part scrolled to, and follows
 * the explorer's own scroller (`data-explorer-content`), which stays the one that scrolls.
 */
import { type ReactNode, type RefObject, useLayoutEffect, useState } from "react";
import {
  GridLayout,
  type Key,
  ListLayout,
  Size,
  TableLayout,
  Virtualizer,
  type VirtualizerProps,
} from "react-aria-components";

/** Where an entry is among the entries, drawn or not; nothing when it is not among them. */
export type RowPlace = (key: Key) => { top: number; bottom: number } | undefined;

/** The list's header scrolls away with its rows, as a table's does; the layout would keep it. */
class ListRowsLayout extends TableLayout<object> {
  protected override buildTableHeader() {
    const header = super.buildTableHeader();
    header.layoutInfo.isSticky = false;
    return header;
  }
}

/** As narrow as a tile goes (4.5rem), and as tall as one is then, till one is measured. */
const tile = new Size(72, 86);

/** A tree's rows are one height, the density's: the last measured stands for those not drawn yet. */
class TreeRowsLayout extends ListLayout<object> {
  override updateItemSize(key: Key, size: Size) {
    this.estimatedRowSize = size.height;
    return super.updateItemSize(key, size);
  }
}

/**
 * Tiles are as tall as their width and their words make them: the last measured stands for those
 * not drawn yet, so a jump far down (End, one revealed) lands where the tile is.
 */
class TilesLayout extends GridLayout<object> {
  #height = tile.height;
  override updateItemSize(key: Key, size: Size) {
    this.#height = size.height;
    return super.updateItemSize(key, size);
  }
  override update(context: Parameters<GridLayout<object>["update"]>[0]) {
    const height = this.#height;
    for (const key of this.virtualizer?.collection.getKeys() ?? []) {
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
}

// Heights are what a row is until it is drawn and measured: the stock theme's.
interface Kind<O> {
  make: () => Exclude<VirtualizerProps<O>["layout"], new () => unknown>;
  options: O;
}
const kindOf = <O,>(kind: Kind<O>) => kind as Kind<object>;
const kinds = {
  tree: kindOf({ make: () => new TreeRowsLayout(), options: { estimatedRowHeight: 22 } }),
  list: kindOf({
    make: () => new ListRowsLayout(),
    options: { estimatedRowHeight: 28, estimatedHeadingHeight: 24 },
  }),
  grid: kindOf({
    make: () => new TilesLayout(),
    options: {},
  }),
};

/** A view's collection (its `children`), only what is in sight of it drawn; `placeOf` is given where each entry is. */
export function ExplorerRows({
  view,
  placeOf,
  children,
}: {
  view: keyof typeof kinds;
  placeOf: RefObject<RowPlace | undefined>;
  children: ReactNode;
}) {
  const { make, options } = kinds[view];
  const [layout] = useState(make);
  useLayoutEffect(() => {
    placeOf.current = (key) => {
      const rect = layout.getLayoutInfo(key)?.rect;
      return rect && { top: rect.y, bottom: rect.maxY };
    };
    return () => {
      placeOf.current = undefined;
    };
  }, [layout, placeOf]);
  return (
    <Virtualizer layout={layout} layoutOptions={options}>
      {children}
    </Virtualizer>
  );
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
  if (!place || left === 0) return;
  if (place.top < content.scrollTop) content.scrollTop = place.top;
  else content.scrollTop = place.bottom - content.clientHeight / 2;
  requestAnimationFrame(() => showRow(content, key, placeOf, then, left - 1));
}
