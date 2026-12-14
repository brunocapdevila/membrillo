import { describe, expect, it } from "vite-plus/test";
import { type DockNode, type Layout, resizeSplit, type Split } from "../../src/workbench/dock.ts";

const tabs = (id: string, basis?: number, collapsed?: boolean): DockNode =>
  ({
    kind: "tabs",
    id,
    panels: [id],
    active: id,
    ...(basis !== undefined && { basis }),
    ...(collapsed && { collapsed }),
  }) as DockNode;

const nested = (id: string, innerBasis: number): DockNode =>
  ({
    kind: "split",
    id,
    direction: "row",
    children: [tabs(`${id}-a`, innerBasis), tabs(`${id}-b`)],
    sizes: [0, 1],
  }) as DockNode;

const inner = (node: DockNode) => (node as Split).children[0]!.basis;

describe("a proportional resize", () => {
  it("(a) scales nested panels by the pixels the view shows, a collapsed sibling taking none", () => {
    const layout: Layout = {
      root: {
        kind: "split",
        id: "outer",
        direction: "row",
        children: [tabs("hidden", 300, true), tabs("side", 200), nested("main", 200)],
        sizes: [0, 0, 1],
      } as Split,
      floating: [],
    };
    // The view: "hidden" is display none, so "main" goes from 1000 - 200 to 1000 - 300 pixels.
    const after = resizeSplit(layout, "outer", 1, 100, 1000, { proportional: true }).root as Split;
    expect(after.children[1]!.basis).toBe(300);
    expect(inner(after.children[2]!)).toBeCloseTo(200 * (700 / 800));
  });

  it("(b) gives a nested panel its size back when the drag returns to where it began", () => {
    let layout: Layout = {
      root: {
        kind: "split",
        id: "outer",
        direction: "row",
        children: [nested("main", 100), tabs("other")],
        sizes: [0.5, 0.5],
      } as Split,
      floating: [],
    };
    // As the gutter sends them: one pointer move at a time.
    for (const delta of [-100, -100, -100, 100, 100, 100])
      layout = resizeSplit(layout, "outer", 0, delta, 1000, { proportional: true });
    const root = layout.root as Split;
    expect(root.sizes[0]).toBeCloseTo(0.5);
    expect(inner(root.children[0]!)).toBeCloseTo(100);
  });
});
