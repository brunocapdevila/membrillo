import { describe, expect, it } from "vite-plus/test";
import {
  fitRect,
  gridSpacing,
  homeView,
  maxZoom,
  minZoom,
  panBy,
  toScreen,
  toWorld,
  zoomAt,
  zoomStep,
} from "../../src/workbench/viewport.ts";

describe("a viewport's view", () => {
  it("maps world to screen and back", () => {
    const view = { x: 10, y: 20, zoom: 2 };
    expect(toScreen(view, { x: 5, y: 5 })).toEqual({ x: 20, y: 30 });
    expect(toWorld(view, { x: 20, y: 30 })).toEqual({ x: 5, y: 5 });
  });

  it("pans", () => {
    expect(panBy(homeView, 5, -3)).toEqual({ x: 5, y: -3, zoom: 1 });
  });

  it("zooms about a point, keeping it in place, within the limits", () => {
    const at = { x: 100, y: 50 };
    const view = zoomAt(homeView, zoomStep, at);
    expect(view.zoom).toBe(zoomStep);
    expect(toScreen(view, toWorld(homeView, at))).toEqual(at);
    expect(zoomAt(homeView, 1000, at).zoom).toBe(maxZoom);
    expect(zoomAt(homeView, 0.0001, at).zoom).toBe(minZoom);
  });

  it("fits content whole and centred", () => {
    const view = fitRect({ x: 0, y: 0, width: 200, height: 100 }, { width: 464, height: 264 });
    expect(view.zoom).toBe(2);
    expect(toScreen(view, { x: 100, y: 50 })).toEqual({ x: 232, y: 132 });
    // Nothing to fit: the content's centre, at zoom 1.
    expect(fitRect({ x: 50, y: 50, width: 0, height: 0 }, { width: 100, height: 100 })).toEqual({
      zoom: 1,
      x: 0,
      y: 0,
    });
    // A viewport smaller than its padding still fits.
    expect(fitRect({ x: 0, y: 0, width: 10, height: 10 }, { width: 10, height: 10 }).zoom).toBe(
      minZoom,
    );
  });

  it("spaces its grid neither cramped nor sparse", () => {
    expect(gridSpacing(1)).toBe(16);
    expect(gridSpacing(0.1)).toBeCloseTo(8);
    expect(gridSpacing(0.05)).toBeCloseTo(20);
    expect(gridSpacing(8)).toBeCloseTo(25.6);
  });
});
