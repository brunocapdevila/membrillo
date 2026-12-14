/** An element's box on screen, as `getBoundingClientRect` gives it. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * How far a scroller scrolls so an item inside it shows whole: 0 when it does already, otherwise the least
 * distance, the item's start first when it is larger than the scroller. Unlike `scrollIntoView`, which scrolls
 * every scrolling ancestor (the page too), only the one scroller moves.
 */
export function revealBy(scroller: Box, item: Box): { x: number; y: number } {
  const along = (start: number, end: number, from: number, to: number) =>
    from < start ? from - start : to > end ? Math.min(to - end, from - start) : 0;
  return {
    x: along(scroller.left, scroller.right, item.left, item.right),
    y: along(scroller.top, scroller.bottom, item.top, item.bottom),
  };
}

/** Scrolls `scroller` alone so `item` shows whole in it. */
export function revealWithin(scroller: HTMLElement, item: HTMLElement): void {
  const { x, y } = revealBy(scroller.getBoundingClientRect(), item.getBoundingClientRect());
  if (x !== 0) scroller.scrollLeft += x;
  if (y !== 0) scroller.scrollTop += y;
}
