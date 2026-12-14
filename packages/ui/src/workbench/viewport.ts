import type { Rect } from "./windows.ts";

/**
 * A viewport's camera on a 2D world: a point in the world shows on screen at
 * `world * zoom + offset`. Plain data; every operation returns a new view.
 */
export interface View {
  x: number;
  y: number;
  zoom: number;
}

export interface Point {
  x: number;
  y: number;
}

export const minZoom = 0.1;
export const maxZoom = 8;
/** The factor one zoom step (a key, a button) changes the zoom by. */
export const zoomStep = 1.25;

export const homeView: View = { x: 0, y: 0, zoom: 1 };

const clampZoom = (zoom: number) => Math.min(maxZoom, Math.max(minZoom, zoom));

export const toScreen = (view: View, point: Point): Point => ({
  x: point.x * view.zoom + view.x,
  y: point.y * view.zoom + view.y,
});

export const toWorld = (view: View, point: Point): Point => ({
  x: (point.x - view.x) / view.zoom,
  y: (point.y - view.y) / view.zoom,
});

export const panBy = (view: View, dx: number, dy: number): View => ({
  ...view,
  x: view.x + dx,
  y: view.y + dy,
});

/** Zooms by `factor`, keeping the world point under the screen point `at` where it is. */
export function zoomAt(view: View, factor: number, at: Point): View {
  const zoom = clampZoom(view.zoom * factor);
  const world = toWorld(view, at);
  return { zoom, x: at.x - world.x * zoom, y: at.y - world.y * zoom };
}

/** The view that shows `content` whole and centred in a viewport of `size`, within `padding`. */
export function fitRect(
  content: Rect,
  size: { width: number; height: number },
  padding = 32,
): View {
  const room = {
    width: Math.max(1, size.width - padding * 2),
    height: Math.max(1, size.height - padding * 2),
  };
  const zoom =
    content.width > 0 && content.height > 0
      ? clampZoom(Math.min(room.width / content.width, room.height / content.height))
      : 1;
  return {
    zoom,
    x: size.width / 2 - (content.x + content.width / 2) * zoom,
    y: size.height / 2 - (content.y + content.height / 2) * zoom,
  };
}

/**
 * Spacing of a viewport's grid on screen: a world step scaled by the zoom,
 * times or over five until it is neither cramped nor sparse.
 */
export function gridSpacing(zoom: number, step = 16): number {
  let spacing = step * zoom;
  while (spacing < 8) spacing *= 5;
  while (spacing > 80) spacing /= 5;
  return spacing;
}
