import { describe, expect, it } from "vite-plus/test";
import {
  mergeValue,
  mergeVector,
  sectionsOf,
  withAxis,
  type Property,
} from "../../src/workbench/inspector.ts";

const river = { name: "River", visible: true, position: [1, 2, 3] };
const rocks = { name: "Rocks", visible: true, position: [1, 5, 3] };

describe("an inspector", () => {
  it("merges a property across the selection, mixed where they differ", () => {
    expect(mergeValue([river, rocks], "visible")).toEqual({ value: true, mixed: false });
    expect(mergeValue([river, rocks], "name")).toEqual({ value: "River", mixed: true });
    expect(mergeValue([river], "name")).toEqual({ value: "River", mixed: false });
    expect(mergeValue([], "name")).toBeUndefined();
  });

  it("merges vectors axis by axis", () => {
    expect(mergeVector([river, rocks], "position")).toEqual({
      value: [1, 2, 3],
      mixed: [false, true, false],
    });
    expect(mergeVector([], "position")).toBeUndefined();
    expect(withAxis([1, 2, 3], 1, 9)).toEqual([1, 9, 3]);
  });

  it("lays the schema out in sections, the ungrouped first", () => {
    const schema: Property[] = [
      { key: "x", label: "X", kind: "number", group: "Transform" },
      { key: "name", label: "Name", kind: "text" },
      { key: "y", label: "Y", kind: "number", group: "Transform" },
      { key: "tint", label: "Tint", kind: "color", group: "Look" },
    ];
    expect(sectionsOf(schema).map(([group, list]) => [group, list.map((p) => p.key)])).toEqual([
      [undefined, ["name"]],
      ["Transform", ["x", "y"]],
      ["Look", ["tint"]],
    ]);
    expect(sectionsOf([schema[0]!]).map(([group]) => group)).toEqual(["Transform"]);
  });
});
