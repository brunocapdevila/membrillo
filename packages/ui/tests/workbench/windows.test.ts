import { describe, expect, it } from "vite-plus/test";
import {
  cascadeRects,
  closeWindow,
  constrain,
  focusWindow,
  keepVisible,
  minimizeWindow,
  minWindowSize,
  openWindow,
  placeWindow,
  resizeRect,
  restoreWindow,
  snapReach,
  snapRect,
  tileRects,
  toggleMaximized,
} from "../../src/workbench/windows.ts";

const area = { x: 0, y: 0, width: 1000, height: 800 };
const at = (id: string) => ({ id, title: id, x: 10, y: 10, width: 300, height: 200 });

describe("windows", () => {
  it("open in front, and re-opening brings one forward and restores it", () => {
    let windows = openWindow([], at("a"));
    windows = openWindow(windows, at("b"));
    expect(windows.map((w) => w.z)).toEqual([1, 2]);
    windows = minimizeWindow(windows, "a");
    windows = openWindow(windows, at("a"));
    expect(windows.find((w) => w.id === "a")).toMatchObject({ z: 3, minimized: false });
    expect(windows).toHaveLength(2);
  });

  it("come to the front when focused, unless already there", () => {
    const windows = openWindow(openWindow([], at("a")), at("b"));
    expect(focusWindow(windows, "a").find((w) => w.id === "a")!.z).toBe(3);
    expect(focusWindow(windows, "b")).toEqual(windows);
    expect(focusWindow(windows, "missing")).toEqual(windows);
  });

  it("close", () => {
    expect(closeWindow(openWindow([], at("a")), "a")).toEqual([]);
  });

  it("stay grabbable: never smaller than the minimum, never out of reach", () => {
    expect(constrain({ x: -5000, y: -50, width: 10, height: 10 }, area)).toEqual({
      x: -minWindowSize.width + keepVisible,
      y: 0,
      ...minWindowSize,
    });
    expect(constrain({ x: 5000, y: 5000, width: 300, height: 200 }, area)).toEqual({
      x: 1000 - keepVisible,
      y: 800 - keepVisible,
      width: 300,
      height: 200,
    });
  });

  it("are placed constrained, and leave maximised when moved", () => {
    let windows = toggleMaximized(openWindow([], at("a")), "a");
    expect(windows[0]!.maximized).toBe(true);
    windows = placeWindow(windows, "a", { x: 50, y: 60, width: 400, height: 300 }, area);
    expect(windows[0]).toMatchObject({ x: 50, y: 60, width: 400, height: 300, maximized: false });
    expect(toggleMaximized(windows, "missing")).toEqual(windows);
  });

  it("minimise and restore", () => {
    const windows = minimizeWindow(openWindow([], at("a")), "a");
    expect(windows[0]!.minimized).toBe(true);
    expect(restoreWindow(windows, "a")[0]!.minimized).toBe(false);
  });

  it("resize from any edge, the far edge staying put", () => {
    const rect = { x: 100, y: 100, width: 300, height: 200 };
    expect(resizeRect(rect, { right: true, bottom: true }, 50, 20)).toEqual({
      x: 100,
      y: 100,
      width: 350,
      height: 220,
    });
    expect(resizeRect(rect, { left: true, top: true }, 50, 20)).toEqual({
      x: 150,
      y: 120,
      width: 250,
      height: 180,
    });
    // Past the minimum, the moving edge stops and the far one holds.
    expect(resizeRect(rect, { left: true, top: true }, 1000, 1000)).toEqual({
      x: 400 - minWindowSize.width,
      y: 300 - minWindowSize.height,
      ...minWindowSize,
    });
    expect(resizeRect(rect, {}, 10, 10)).toEqual(rect);
  });

  it("snap flush to the area's edges within reach, and not beyond it", () => {
    const rect = { x: 5, y: 795 - 200, width: 300, height: 200 };
    expect(snapRect(rect, area, [])).toMatchObject({ x: 0, y: 600 });
    const far = { x: 50, y: 50, width: 300, height: 200 };
    expect(snapRect(far, area, [])).toEqual(far);
    expect(snapRect({ ...far, x: 5 }, area, [], 2)).toMatchObject({ x: 5 });
    expect(snapReach).toBeGreaterThan(0);
  });

  it("snap edge to edge with a window level with them, not one far off", () => {
    const other = { x: 400, y: 100, width: 200, height: 200 };
    // Level with it: its left edge pulls this one's right edge.
    expect(snapRect({ x: 95, y: 150, width: 300, height: 100 }, area, [other])).toMatchObject({
      x: 100,
    });
    // Below it, level in x: its bottom pulls this one's top.
    expect(snapRect({ x: 420, y: 304, width: 100, height: 100 }, area, [other])).toMatchObject({
      y: 300,
    });
    // Nowhere near level: its sides do not count.
    const away = { x: 95, y: 500, width: 300, height: 100 };
    expect(snapRect(away, area, [other])).toEqual(away);
  });

  it("tile to fill the area, the last row sharing its width", () => {
    expect(tileRects(0, area)).toEqual([]);
    expect(tileRects(1, area)).toEqual([area]);
    const three = tileRects(3, area);
    expect(three.slice(0, 2)).toEqual([
      { x: 0, y: 0, width: 500, height: 400 },
      { x: 500, y: 0, width: 500, height: 400 },
    ]);
    expect(three[2]).toEqual({ x: 0, y: 400, width: 1000, height: 400 });
    expect(tileRects(4, area)[3]).toEqual({ x: 500, y: 400, width: 500, height: 400 });
  });

  it("cascade a step at a time, back to the corner when out of room", () => {
    const rects = cascadeRects(3, area);
    expect(rects.map((r) => [r.x, r.y])).toEqual([
      [0, 0],
      [28, 28],
      [56, 56],
    ]);
    expect(rects[0]).toMatchObject({ width: 480, height: 360 });
    const small = { x: 10, y: 10, width: 200, height: 120 };
    const tight = cascadeRects(3, small);
    // No room for a step: they all start at the corner.
    expect(tight.map((r) => r.x)).toEqual([10, 10, 10]);
    expect(tight[0]).toMatchObject({ width: minWindowSize.width, height: minWindowSize.height });
    const none = cascadeRects(2, { x: 0, y: 0, width: 100, height: 50 });
    expect(none.map((r) => r.x)).toEqual([0, 0]);
  });
});
