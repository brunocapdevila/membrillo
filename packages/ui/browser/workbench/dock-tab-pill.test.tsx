import { colorMode, structure } from "@membrillo/design/theme";
import { I18nProvider } from "../../src/index.ts";
import { useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { DockView, split, tabs, toggleFoldedGroup } from "../../src/workbench/index.ts";
import { settled } from "./settled.ts";

/** A tab between tiles, a pill in its tile's corner: as far from every edge, and pressed where it looks to be. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

async function shown(folded: string[]) {
  const start = {
    root: split("all", "row", [tabs("a", ["one", "two"]), tabs("b", ["three", "four"])]),
    floating: [],
  };
  const panels = Object.fromEntries(
    ["one", "two", "three", "four"].map((id) => [id, { title: id, render: () => id }]),
  );
  function Page() {
    const [now, setNow] = useState(() => folded.reduce(toggleFoldedGroup, start));
    return <DockView layout={now} onLayoutChange={setNow} panels={panels} />;
  }
  host = document.createElement("div");
  host.className = `${colorMode.light} ${structure.tiles}`;
  host.style.cssText = "position: relative; width: 900px; height: 600px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Page />
    </I18nProvider>,
  );
  await settled();
  const box = (selector: string) => host!.querySelector(selector)!.getBoundingClientRect();
  return {
    tile: box("[data-dock-group=a]"),
    header: box("[data-dock-group=a] > *"),
    tab: box("[data-dock-group=a] [role=tab]"),
  };
}

it("is as far from its tile's start as from its header's two sides", async () => {
  const { tile, header, tab } = await shown([]);
  const start = tab.left - tile.left;
  expect(start).toBeGreaterThan(1);
  expect(tab.top - tile.top).toBeCloseTo(start, 1);
  expect(header.bottom - tab.bottom).toBeCloseTo(start, 1);
});

it("is so in an upright strip", async () => {
  const { tile, tab } = await shown(["a"]);
  const start = tab.top - tile.top;
  expect(start).toBeGreaterThan(1);
  expect(tab.left - tile.left).toBeCloseTo(start, 1);
  expect(tile.right - tab.right).toBeCloseTo(start, 1);
});

it("is pressed from the header's edge, its label and its close button where they are", async () => {
  const { tile, tab } = await shown([]);
  const at = (x: number, y: number) => document.elementFromPoint(x, y)!;
  const middle = (tab.top + tab.bottom) / 2;
  expect(at(tab.left + 15, tile.top + 1.5).closest("[role=tab]")).not.toBeNull();
  expect(at(tab.left + 15, middle).closest("[data-panel]")).not.toBeNull();
  const close = host!.querySelector<HTMLElement>("[role=tab] [aria-hidden]")!;
  close.style.visibility = "visible";
  const { left, right } = close.getBoundingClientRect();
  expect(close.contains(at((left + right) / 2, middle))).toBe(true);
});
