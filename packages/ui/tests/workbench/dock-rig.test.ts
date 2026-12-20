import { describe, expect, it } from "vite-plus/test";
import {
  groupsOf,
  parseLayout,
  resizeSplit,
  serializeLayout,
  type DockNode,
  type Layout,
} from "../../src/workbench/dock.ts";
import { layoutFrom, type Rig } from "../../src/workbench/dock-rig.ts";

/** A node as a line: `row(a 16rem | b 1)`, linked splits with a `*`. */
function drawn(node: DockNode): string {
  if (node.kind === "tabs") return `${node.id}[${node.panels.join(" ")}]`;
  const parts = node.children.map((child, i) => {
    const size = child.basis ?? Math.round(node.sizes[i]! * 100) / 100;
    return `${drawn(child)} ${typeof size === "number" && child.basis !== undefined ? `${size}px` : size}`;
  });
  return `${node.direction}${node.linked ? "*" : ""}(${parts.join(" | ")})`;
}
const read = (rig: Rig, contents: Record<string, string[]>) =>
  drawn(layoutFrom(rig, contents).root!);
/** Each area with one panel of its name. */
const each = (...names: string[]) => Object.fromEntries(names.map((name) => [name, [name]]));

describe("a rig in one template", () => {
  it("is cut along its straight lines, its sizes kept", () => {
    const template = `
      "left  main    right"  1fr
      "left  bottom  right"  12rem
      / 16rem 1fr 300px
    `;
    const contents = {
      left: ["scene", "search"],
      main: ["viewport"],
      bottom: ["console", "stats"],
      right: ["inspector"],
    };
    expect(read({ template }, contents)).toBe(
      "row(left[scene search] 16rem | column(main[viewport] 1 | bottom[console stats] 12rem) 1 | right[inspector] 300px)",
    );
    expect(groupsOf(layoutFrom({ template }, contents))[0]!.active).toBe("scene");
  });
  it("shares what has no size, and reads single quotes and one line", () => {
    expect(read({ template: `'a b c'` }, each("a", "b", "c"))).toBe(
      "row(a[a] 0.33 | b[b] 0.33 | c[c] 0.33)",
    );
    expect(read({ template: `"a" 3fr "b"` }, each("a", "b"))).toBe("column(a[a] 0.75 | b[b] 0.25)");
    expect(read({ template: `"a"` }, each("a"))).toBe("a[a]");
  });
  it("cuts across where no upright line goes all the way", () => {
    expect(read({ template: `"top top" 5rem "a b" / 1fr 2fr` }, each("top", "a", "b"))).toBe(
      "column(top[top] 5rem | row(a[a] 0.33 | b[b] 0.67) 1)",
    );
  });
  it("shares the lines its columns are cut at", () => {
    expect(read({ template: `"a b" "c d" 12rem` }, each("a", "b", "c", "d"))).toBe(
      "row(column*(a[a] 1 | c[c] 12rem) 0.5 | column*(b[b] 1 | d[d] 12rem) 0.5)",
    );
  });
  it("leaves columns cut at different lines to themselves", () => {
    const template = `"a c" 30fr "b c" 20fr "b d" 50fr`;
    expect(read({ template }, each("a", "b", "c", "d"))).toBe(
      "row(column(a[a] 0.3 | b[b] 0.7) 0.5 | column(c[c] 0.5 | d[d] 0.5) 0.5)",
    );
  });
});

describe("a rig in a rig", () => {
  const rig: Rig = {
    template: `"left center right" / 16rem 1fr 18rem`,
    areas: { center: { template: `"main" "bottom" 12rem` } },
  };
  it("divides an area by lines of its own, its contents named as the others", () => {
    expect(read(rig, each("left", "main", "bottom", "right"))).toBe(
      "row(left[left] 16rem | column(main[main] 1 | bottom[bottom] 12rem) 1 | right[right] 18rem)",
    );
    expect(layoutFrom(rig, each("left", "main", "bottom")).root).toMatchObject({
      children: [{ id: "left" }, { id: "center", kind: "split" }],
    });
  });
  it("gives columns cut alike lines of their own", () => {
    const nested: Rig = {
      template: `"one two"`,
      areas: { one: { template: `"a" "c"` }, two: { template: `"b" "d"` } },
    };
    expect(read(nested, each("a", "b", "c", "d"))).not.toContain("*");
  });
  it("leaves out an area with no panel, its room to the others", () => {
    expect(read(rig, each("left", "main"))).toBe("row(left[left] 16rem | main[main] 1)");
    expect(layoutFrom(rig, {}).root).toBeNull();
  });
});

describe("a rig that cannot be", () => {
  const cases: [string, Rig, Record<string, string[]>, RegExp][] = [
    [
      "a pinwheel",
      { template: `"a a b" "d e b" "d c c"` },
      {},
      /no straight line divides "a b d e c"/,
    ],
    ["an area in an L", { template: `"a a" "a b"` }, {}, /"a" is not a rectangle/],
    ["an area in two places", { template: `"a b a"` }, {}, /"a" is not a rectangle/],
    ["uneven rows", { template: `"a b" "c"` }, {}, /rows name 2 and 1 areas/],
    ["no area", { template: `` }, {}, /names no area/],
    ["too few widths", { template: `"a b" / 1fr` }, {}, /2 columns are named and 1 widths/],
    ["a size of another unit", { template: `"a b" / 30% 1fr` }, {}, /"30%" is not a size/],
    ["no size at all", { template: `"a b" / 0fr 1fr` }, {}, /"0fr" is not a size/],
    ["two sizes of one row", { template: `"a" 1fr 2fr` }, {}, /2fr follows no row/],
    ["a size before any row", { template: `1fr "a"` }, {}, /1fr follows no row/],
    [
      "columns sharing some lines",
      { template: `"a b" "a c" "d e"` },
      {},
      /"a d" and "b c e" share some of their lines/,
    ],
    [
      "a part over two units",
      { template: `"a c" 1fr "b c" 5rem "b d" 1fr` },
      {},
      /"b" covers sizes of different units/,
    ],
    ["contents in no area", { template: `"a"` }, { b: ["x"] }, /the rig has no area "b"/],
    [
      "a panel in two places",
      { template: `"a b"` },
      { a: ["x"], b: ["x"] },
      /"x" is in two places/,
    ],
    [
      "contents in a divided area",
      { template: `"a b"`, areas: { a: { template: `"c" "d"` } } },
      { a: ["x"] },
      /"a" is divided/,
    ],
    [
      "a rig for no area",
      { template: `"a"`, areas: { b: { template: `"c"` } } },
      {},
      /no area "b"/,
    ],
    [
      "a name twice",
      { template: `"a b"`, areas: { a: { template: `"b" "c"` } } },
      {},
      /two areas are called "b"/,
    ],
  ];
  it.each(cases)("says why: %s", (_, rig, contents, said) => {
    expect(() => layoutFrom(rig, contents)).toThrow(said);
  });
});

describe("sizes in rem", () => {
  const layout: Layout = layoutFrom(
    { template: `"side main" / 16rem 1fr` },
    { side: ["tree"], main: ["view"] },
  );
  const side = (now: Layout) => (now.root as { children: DockNode[] }).children[0]!.basis;
  it("stay in rem as a line is dragged, at the page's own", () => {
    expect(side(resizeSplit(layout, "side+main", 0, 32, 1000))).toBe("18rem");
    expect(side(resizeSplit(layout, "side+main", 0, 40, 1000, { rem: 20 }))).toBe("18rem");
    // No smaller than 80 pixels.
    expect(side(resizeSplit(layout, "side+main", 0, -900, 1000))).toBe("5rem");
  });
  it("are kept, and read back", () => {
    const text = serializeLayout(layout);
    expect(parseLayout(text, ["tree", "view"])!.root).toEqual(layout.root);
    const odd = text.replace("16rem", "16em");
    expect(parseLayout(odd, ["tree", "view"])).toBeNull();
  });
  it("scale with what is round them, in their unit", () => {
    const nested = layoutFrom(
      {
        template: `"a b" / 1fr 1fr`,
        areas: { a: { template: `"c" "d"`, areas: { c: { template: `"e f" / 10rem 1fr` } } } },
      },
      { e: ["e"], f: ["f"], d: ["d"], b: ["b"] },
    );
    const wider = resizeSplit(nested, "a+b", 0, 100, 1000, { proportional: true });
    expect(drawn(wider.root!)).toContain("e[e] 12rem");
  });
});
