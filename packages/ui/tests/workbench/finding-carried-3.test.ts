import { expect, it } from "vite-plus/test";
import { entriesAt, groupRows, type Place, type Resource } from "../../src/workbench/explorer.ts";

const top: Place = { kind: "folder", location: "library", folder: "" };
const shelf = { favorites: [], recent: [] };
const scene: Resource = {
  key: "forest",
  name: "forest",
  location: "library",
  folder: "",
  kind: "Scene",
};
const light: Resource = {
  key: "forest#light",
  name: "forest light",
  location: "library",
  folder: "",
  kind: "Baked light",
  within: "forest",
};

it("lists a carried resource found by the filter in its own kind, counted, as any", () => {
  const found = entriesAt([scene, light], top, shelf, "forest");
  expect(found.map((entry) => (entry.kind === "resource" ? entry.resource.key : ""))).toEqual([
    "forest",
    "forest#light",
  ]);
  expect(groupRows(found, new Set())).toEqual([
    { kind: "group", name: "Scene", count: 1, folded: false },
    { kind: "resource", resource: scene },
    { kind: "group", name: "Baked light", count: 1, folded: false },
    { kind: "resource", resource: light },
  ]);
});
