/**
 * Floating windows as plain data: where each is, which is in front, which
 * are minimised or maximised. Every operation returns a new state.
 */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowState extends Rect {
  id: string;
  title: string;
  /** Stacking order: the highest is in front. */
  z: number;
  minimized: boolean;
  maximized: boolean;
}

export const minWindowSize = { width: 160, height: 96 };
/** How much of a window must stay inside its area, so it can always be grabbed again. */
export const keepVisible = 48;

const top = (windows: readonly WindowState[]) => Math.max(0, ...windows.map((w) => w.z));

const update = (windows: readonly WindowState[], id: string, change: Partial<WindowState>) =>
  windows.map((window) => (window.id === id ? { ...window, ...change } : window));

/** Opens a window in front; an open one with the same id is brought forward and restored. */
export function openWindow(
  windows: readonly WindowState[],
  window: Omit<WindowState, "z" | "minimized" | "maximized">,
): WindowState[] {
  if (windows.some((w) => w.id === window.id))
    return update(windows, window.id, { z: top(windows) + 1, minimized: false });
  return [...windows, { ...window, z: top(windows) + 1, minimized: false, maximized: false }];
}

export const closeWindow = (windows: readonly WindowState[], id: string) =>
  windows.filter((window) => window.id !== id);

/** Brings a window to the front, unless it already is. */
export function focusWindow(windows: readonly WindowState[], id: string): WindowState[] {
  const window = windows.find((w) => w.id === id);
  if (!window || window.z === top(windows)) return [...windows];
  return update(windows, id, { z: top(windows) + 1 });
}

/** A rect kept grabbable: at least its minimum size, and partly inside `area`. */
export function constrain(rect: Rect, area: Rect): Rect {
  const width = Math.max(minWindowSize.width, rect.width);
  const height = Math.max(minWindowSize.height, rect.height);
  const x = Math.min(
    area.x + area.width - keepVisible,
    Math.max(area.x - width + keepVisible, rect.x),
  );
  // The title bar never leaves the top of the area.
  const y = Math.min(area.y + area.height - keepVisible, Math.max(area.y, rect.y));
  return { x, y, width, height };
}

export const placeWindow = (windows: readonly WindowState[], id: string, rect: Rect, area: Rect) =>
  update(windows, id, { ...constrain(rect, area), maximized: false });

export const minimizeWindow = (windows: readonly WindowState[], id: string) =>
  update(windows, id, { minimized: true });

export const restoreWindow = (windows: readonly WindowState[], id: string) =>
  update(focusWindow(windows, id), id, { minimized: false });

export function toggleMaximized(windows: readonly WindowState[], id: string): WindowState[] {
  const window = windows.find((w) => w.id === id);
  return window
    ? update(focusWindow(windows, id), id, { maximized: !window.maximized })
    : [...windows];
}

/** Which edges a resize handle moves. */
export interface Edges {
  top?: boolean;
  right?: boolean;
  bottom?: boolean;
  left?: boolean;
}

/** A rect dragged by its edges: moving the left or top edge moves the origin, never past the minimum size. */
export function resizeRect(rect: Rect, edges: Edges, dx: number, dy: number): Rect {
  let { x, y, width, height } = rect;
  if (edges.right) width = Math.max(minWindowSize.width, width + dx);
  if (edges.bottom) height = Math.max(minWindowSize.height, height + dy);
  if (edges.left) {
    const next = Math.max(minWindowSize.width, width - dx);
    x += width - next;
    width = next;
  }
  if (edges.top) {
    const next = Math.max(minWindowSize.height, height - dy);
    y += height - next;
    height = next;
  }
  return { x, y, width, height };
}

/** How near, in pixels, an edge pulls a moved window flush to it. */
export const snapReach = 8;

const overlaps = (a0: number, a1: number, b0: number, b1: number) => a0 <= b1 && b0 <= a1;

/** `start`, moved so one end of [start, start + length] sits on the nearest line in reach. */
function snapAxis(start: number, length: number, lines: number[], reach: number) {
  let best = start;
  let nearest = reach + 1;
  for (const line of lines)
    for (const edge of [start, start + length]) {
      const distance = Math.abs(line - edge);
      if (distance < nearest) {
        nearest = distance;
        best = start + line - edge;
      }
    }
  return best;
}

/**
 * A moved window pulled flush to the nearest edge in reach: the area's, or
 * another window's beside it, so windows line up edge to edge.
 */
export function snapRect(rect: Rect, area: Rect, others: readonly Rect[], reach = snapReach): Rect {
  const xs = [area.x, area.x + area.width];
  const ys = [area.y, area.y + area.height];
  for (const other of others) {
    // Another window's sides count only where the two are level with each other.
    if (overlaps(rect.y, rect.y + rect.height, other.y, other.y + other.height))
      xs.push(other.x, other.x + other.width);
    if (overlaps(rect.x, rect.x + rect.width, other.x, other.x + other.width))
      ys.push(other.y, other.y + other.height);
  }
  return {
    ...rect,
    x: snapAxis(rect.x, rect.width, xs, reach),
    y: snapAxis(rect.y, rect.height, ys, reach),
  };
}

/** `count` windows tiled to fill `area`: a grid as near square as fits, the last row stretched. */
export function tileRects(count: number, area: Rect): Rect[] {
  if (count <= 0) return [];
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const height = area.height / rows;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    // The last row may hold fewer: they share its width.
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const width = area.width / inRow;
    return {
      x: area.x + (i - row * columns) * width,
      y: area.y + row * height,
      width,
      height,
    };
  });
}

/** `count` windows cascaded from the area's corner, each a step down and right of the last. */
export function cascadeRects(count: number, area: Rect, step = 28): Rect[] {
  const width = Math.max(minWindowSize.width, Math.min(480, area.width * 0.6));
  const height = Math.max(minWindowSize.height, Math.min(360, area.height * 0.6));
  // Back to the corner when the cascade would run off the area.
  const fits = Math.max(
    1,
    Math.floor(Math.min(area.width - width, area.height - height) / step) + 1,
  );
  return Array.from({ length: count }, (_, i) => ({
    x: area.x + (i % fits) * step,
    y: area.y + (i % fits) * step,
    width,
    height,
  }));
}
