import { expect, it } from "vite-plus/test";
import { entriesAt, type Entry, type Place, type Resource } from "../../src/workbench/explorer.ts";

const top: Place = { kind: "folder", location: "library", folder: "" };
const shelf = { favorites: [], recent: [] };
const keys = (entries: Entry[]) =>
  entries.map((entry) => (entry.kind === "folder" ? entry.name : entry.resource.key));
const at = (key: string, within?: string): Resource => ({
  key,
  name: key,
  location: "library",
  folder: "",
  ...(within === undefined ? {} : { within }),
});

it("shows a resource carried by a carried one once both carriers are unfolded", () => {
  const all = [at("song"), at("instrument", "song"), at("sample", "instrument")];
  expect(keys(entriesAt(all, top, shelf, "", false, new Set(["song", "instrument"])))).toEqual([
    "song",
    "instrument",
    "sample",
  ]);
});

it("does not lose two resources that carry each other", () => {
  const all = [at("A", "B"), at("B", "A")];
  const shown = keys(entriesAt(all, top, shelf, "", false, new Set(["A", "B"])));
  expect(shown.length).toBeGreaterThan(0);
});
