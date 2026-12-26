import { colorMode, structure } from "@membrillo/design/theme";
import { I18nProvider } from "../../src/index.ts";
import { useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { DockView, split, tabs, toggleFoldedGroup } from "../../src/workbench/index.ts";
import { settled } from "./settled.ts";

/** A dock's tabs. Between tiles, a pill in its tile's corner: as far from every edge, and pressed where it looks to be. */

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
  const { left, right } = close.getBoundingClientRect();
  expect(close.contains(at((left + right) / 2, middle))).toBe(true);
});

const pills = () => [...host!.querySelectorAll<HTMLElement>("[data-dock-group=a] [role=tab]")];
const now = () =>
  pills().map((tab) => `${tab.textContent}${tab.ariaSelected === "true" ? "*" : ""}`);
/** Where a tab's close button is, shown or not. */
const closeOf = (tab: HTMLElement) => tab.querySelector<HTMLElement>("[aria-hidden]")!;

it("closes by its × only once it is the one chosen: a press there before chooses it", async () => {
  await shown([]);
  const edges = () => pills().map((tab) => Math.round(tab.getBoundingClientRect().left));
  const before = edges();
  const two = pills()[1]!;
  const spot = closeOf(two).getBoundingClientRect();
  // After its name, over none of it.
  const name = two.querySelector("[data-panel]")!.getBoundingClientRect();
  expect(spot.left).toBeGreaterThanOrEqual(name.right);
  const { left, top } = two.getBoundingClientRect();
  const position = { x: spot.left - left + spot.width / 2, y: spot.top - top + spot.height / 2 };
  await userEvent.click(two, { position });
  await settled();
  expect(now()).toEqual(["one", "two*"]);
  expect(edges()).toEqual(before);
  await userEvent.click(two, { position });
  await settled();
  expect(now()).toEqual(["one*"]);
});

it("is not closed by a double press that chooses it", async () => {
  await shown([]);
  const two = pills()[1]!;
  const box = two.getBoundingClientRect();
  const spot = closeOf(two).getBoundingClientRect();
  await userEvent.dblClick(two, {
    position: { x: spot.left - box.left + spot.width / 2, y: box.height / 2 },
  });
  await settled();
  expect(now()).toEqual(["one", "two*"]);
});

it("closes by the middle button, chosen or not", async () => {
  await shown([]);
  // Sent by hand: Firefox driven by a test makes none of a middle press, on anything.
  pills()[1]!.dispatchEvent(new MouseEvent("auxclick", { button: 1, bubbles: true }));
  await settled();
  expect(now()).toEqual(["one*"]);
});

it("says by the pointer that it has a right-click menu, but on its close button", async () => {
  await shown([]);
  const tab = host!.querySelector<HTMLElement>("[data-dock-group=a] [role=tab]")!;
  const cursor = (element: Element) => getComputedStyle(element).cursor;
  expect(cursor(tab)).toBe("context-menu");
  expect(cursor(tab.querySelector("[data-panel]")!)).toBe("context-menu");
  const close = tab.querySelector('[class*="tabClose"]');
  if (close) expect(cursor(close)).toBe("default");
  await userEvent.click(tab, { button: "right" });
  await expect.poll(() => document.querySelector('[role="menuitem"]')).not.toBeNull();
  await userEvent.keyboard("{Escape}");
});
