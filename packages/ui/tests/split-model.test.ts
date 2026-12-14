import { describe, expect, it } from "vite-plus/test";
import {
  dragPane,
  moveBoundary,
  resizedPane,
  shownSize,
  sizeToLimit,
  toggleCollapsed,
  type PaneLimits,
  type PaneState,
} from "../src/layout/split-model.ts";

const nav: PaneLimits = { minSize: 160, maxSize: 400, collapsible: true, collapsedSize: 8 };
const main: PaneLimits = {};
const aside: PaneLimits = { minSize: 200 };
const open = (size: number | null): PaneState => ({ size, collapsed: false });

describe("a split view's panes", () => {
  it("show their size, their collapsed size, or nothing fixed", () => {
    expect(shownSize(nav, open(240))).toBe(240);
    expect(shownSize(nav, { size: 240, collapsed: true })).toBe(8);
    expect(shownSize({ collapsible: true }, { size: 240, collapsed: true })).toBe(0);
    expect(shownSize(main, open(null))).toBeNull();
  });

  it("drag within their limits", () => {
    expect(dragPane(nav, open(240), 40)).toEqual(open(280));
    expect(dragPane(nav, open(240), 1000)).toEqual(open(400));
    expect(dragPane(aside, open(240), -100)).toEqual(open(200));
    expect(dragPane({}, open(100), -500)).toEqual(open(0));
    expect(dragPane(main, open(null), 50)).toEqual(open(null));
  });

  it("collapse below half their minimum, keeping their size, and open dragged back", () => {
    const collapsed = dragPane(nav, open(240), -200);
    expect(collapsed).toEqual({ size: 240, collapsed: true });
    // From collapsed (8px shown), a drag past half the minimum opens it.
    expect(dragPane(nav, collapsed, 100)).toEqual(open(160));
    expect(dragPane(nav, collapsed, 20)).toEqual(collapsed);
  });

  it("move a boundary through the fixed pane beside it", () => {
    const states = [open(240), open(null), open(300)];
    const panes = [nav, main, aside];
    expect(resizedPane(states, 0)).toBe(0);
    expect(resizedPane(states, 1)).toBe(2);
    expect(resizedPane([open(null), open(null)], 0)).toBeNull();
    expect(moveBoundary(panes, states, 0, 20)[0]).toEqual(open(260));
    // The pane after the boundary shrinks as it moves right.
    expect(moveBoundary(panes, states, 1, 20)[2]).toEqual(open(280));
    expect(moveBoundary([main, main], [open(null), open(null)], 0, 20)).toEqual([
      open(null),
      open(null),
    ]);
  });

  it("toggle collapsed, opening at least at their minimum", () => {
    const states = [{ size: 100, collapsed: true }, open(null)];
    expect(toggleCollapsed([nav, main], states, 0)[0]).toEqual(open(160));
    expect(toggleCollapsed([nav, main], [open(240), open(null)], 0)[0]).toEqual({
      size: 240,
      collapsed: true,
    });
    expect(toggleCollapsed([{ collapsible: true }], [open(null)], 0)[0]).toEqual({
      size: null,
      collapsed: true,
    });
    expect(toggleCollapsed([{ collapsible: true }], [{ size: 50, collapsed: true }], 0)[0]).toEqual(
      open(50),
    );
    expect(toggleCollapsed([main], [open(null)], 0)).toEqual([open(null)]);
    expect(toggleCollapsed([nav], [open(240)], 3)).toEqual([open(240)]);
  });

  it("go to their minimum or maximum", () => {
    expect(sizeToLimit([nav], [open(240)], 0, "min")[0]).toEqual(open(160));
    expect(sizeToLimit([nav], [open(240)], 0, "max")[0]).toEqual(open(400));
    expect(sizeToLimit([{}], [open(240)], 0, "min")[0]).toEqual(open(0));
    expect(sizeToLimit([{}], [open(240)], 0, "max")[0]).toEqual(open(240));
    expect(sizeToLimit([main], [open(null)], 0, "max")).toEqual([open(null)]);
    expect(sizeToLimit([], [], 0, "max")).toEqual([]);
  });
});
