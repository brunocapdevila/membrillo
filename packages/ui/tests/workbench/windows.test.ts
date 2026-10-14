import { describe, expect, it } from "vite-plus/test";
import {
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
  toggleMaximized,
} from "../src/windows.ts";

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
});
