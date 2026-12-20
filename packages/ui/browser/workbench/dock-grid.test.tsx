import { I18nProvider } from "../../src/index.ts";
import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  DockView,
  type Layout,
  layoutFrom,
  parseLayout,
  serializeLayout,
} from "../../src/workbench/index.ts";

/** The dock's panes as a user sizes, folds and maximises them, on the page's own grid. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const names = ["side", "top", "bottom", "right", "low"];
const editor = layoutFrom(
  { template: `"side top right" 1fr "side bottom right" 10rem / 15rem 1fr 12rem` },
  Object.fromEntries(names.slice(0, 4).map((name) => [name, [name]])),
);
const four = layoutFrom(
  { template: `"top right" 2fr "bottom low" 1fr / 1fr 1fr` },
  Object.fromEntries(names.slice(1).map((name) => [name, [name]])),
);

/** A dock 1000 by 600. */
async function shown(start: Layout) {
  let layout = start;
  const panels = Object.fromEntries(
    names.map((id) => [id, { title: id, render: () => <p data-content={id}>{id}</p> }]),
  );
  function Page() {
    const [now, setNow] = useState(start);
    layout = now;
    return <DockView layout={now} onLayoutChange={setNow} panels={panels} />;
  }
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 1000px; height: 600px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <I18nProvider locale="en-GB">
        <Page />
      </I18nProvider>,
    ),
  );
  const group = (id: string) => host!.querySelector<HTMLElement>(`[data-dock-group="${id}"]`)!;
  const box = (id: string) => {
    const { width, height } = group(id).getBoundingClientRect();
    return [Math.round(width), Math.round(height)] as const;
  };
  return {
    group,
    box,
    layout: () => layout,
    /** Presses a button of a group's header, with a key held. */
    press: async (id: string, name: string, key?: string) => {
      if (key) {
        await userEvent.hover(group(id).querySelector("[role=tab]")!);
        await userEvent.keyboard(`{${key}>}`);
      }
      const button = group(id).querySelector<HTMLElement>(
        `[aria-label="${key ? "Maximise group" : name}"]`,
      )!;
      if (key) {
        // Pointed at, it says what the key held makes it do.
        await userEvent.hover(button);
        await expect.poll(() => button.ariaLabel).toBe(name);
      }
      await userEvent.click(button);
      if (key) await userEvent.keyboard(`{/${key}}`);
    },
    settled: async () => {
      const all = () => names.map((id) => group(id) && box(id).join()).join(" ");
      for (let last = ""; last !== all(); await new Promise((done) => setTimeout(done, 60)))
        last = all();
    },
    lines: () => [...host!.querySelectorAll<HTMLElement>("[role=separator]")],
  };
}

const strip = 60;

it("a group folds to an upright strip in a row, a flat one in a column, and opens as it was", async () => {
  const { box, press, settled, group } = await shown(editor);
  const before = names.slice(0, 4).map(box);
  await press("side", "Minimise group");
  await settled();
  expect(box("side")[0]).toBeLessThan(strip);
  expect(box("side")[1]).toBe(before[0]![1]);
  expect(box("top")[0]).toBeGreaterThan(before[1]![0] + 150);
  await press("bottom", "Minimise group");
  await settled();
  expect(box("bottom")[1]).toBeLessThan(strip);
  expect(box("bottom")[0]).toBe(box("top")[0]);
  // A strip opens by a press on its title.
  await userEvent.click(group("side").querySelector("[role=tab]")!);
  await press("bottom", "Open group");
  await settled();
  expect(names.slice(0, 4).map(box)).toEqual(before);
});

it("a column with every group folded is a strip of its row", async () => {
  const { box, press, settled, group } = await shown(editor);
  await press("top", "Minimise group");
  await press("bottom", "Minimise group");
  await settled();
  expect([box("top")[0] < strip, box("bottom")[0] < strip]).toEqual([true, true]);
  // With none to share the rest, the side panels fill it.
  expect(box("side")[0] + box("right")[0]).toBeGreaterThan(900);
  await userEvent.click(group("bottom").querySelector("[role=tab]")!);
  await settled();
  expect(box("bottom")[0]).toBeGreaterThan(400);
  expect(box("top")[1]).toBeLessThan(strip);
});

it("maximised, a group fills the dock; with Shift its column, with Alt its row", async () => {
  const { box, press, settled, layout } = await shown(editor);
  const before = names.slice(0, 4).map(box);
  await press("top", "Maximise group");
  await settled();
  expect(box("top")[0]).toBeGreaterThan(980);
  expect(box("side")).toEqual([0, 0]);
  await press("top", "Restore group");
  await settled();
  expect(names.slice(0, 4).map(box)).toEqual(before);

  await press("bottom", "Maximise in its column", "Shift");
  await settled();
  expect(box("top")[1]).toBeLessThan(strip);
  expect(box("bottom")[1]).toBeGreaterThan(500);
  expect(box("side")).toEqual(before[0]);
  // The strip beside it takes its place.
  await press("top", "Open group");
  await settled();
  expect(layout()).toMatchObject({ maximized: "top", maximizedIn: "column" });
  expect(box("bottom")[1]).toBeLessThan(strip);
  const saved = parseLayout(serializeLayout(layout()), names);
  expect(saved).toMatchObject({ maximized: "top", maximizedIn: "column" });
  await press("top", "Restore group");

  await press("bottom", "Maximise in its row", "Alt");
  await settled();
  expect([box("side")[0] < strip, box("right")[0] < strip]).toEqual([true, true]);
  expect(box("bottom")[1]).toBe(before[2]![1]);
  await press("bottom", "Restore group");
  await settled();
  expect(names.slice(0, 4).map(box)).toEqual(before);
});

it("a line of one template moves in both columns", async () => {
  const { box, settled, lines } = await shown(four);
  expect(box("top")).toEqual(box("right"));
  const before = box("top")[1];
  const flat = lines().filter((line) => line.ariaOrientation === "horizontal");
  expect(flat).toHaveLength(2);
  for (const [i, key] of ["ArrowUp", "ArrowUp", "ArrowDown"].entries()) {
    flat[i % 2]!.focus();
    await userEvent.keyboard(`{${key}}`);
  }
  await settled();
  expect(Math.abs(box("top")[1] - (before - 16))).toBeLessThanOrEqual(1);
  expect(box("right")).toEqual(box("top"));
  expect(box("low")).toEqual(box("bottom"));
});

it("a pane slides between its sizes, with no jump", async () => {
  const { box, press, group } = await shown(editor);
  const motion = document.createElement("style");
  motion.textContent = "[data-dock] * { transition-duration: 600ms !important }";
  document.head.append(motion);
  try {
    for (const name of ["Minimise group", "Open group", "Maximise group", "Restore group"]) {
      const widths = [box("side")[0]];
      const pressed = press("side", name);
      for (const end = performance.now() + 1200; performance.now() < end;) {
        await new Promise(requestAnimationFrame);
        widths.push(box("side")[0]);
      }
      await pressed;
      const whole = Math.abs(widths.at(-1)! - widths[0]!);
      expect(whole, name).toBeGreaterThan(150);
      const moved = new Set(widths).size;
      expect(moved, `${name}: ${[...new Set(widths)].join(" ")}`).toBeGreaterThan(6);
    }
  } finally {
    motion.remove();
  }
  expect(group("side").dataset.folded).toBeUndefined();
});
