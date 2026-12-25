/**
 * A row of the tree in a narrow panel: its badge and its actions stay inside it however deep it is
 * and however long its name, which gives way; and a name there is room for is not cut for a detail.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import {
  createExplorerModel,
  Explorer,
  type ExplorerPlace,
  type Resource,
} from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

async function until(check: () => boolean, what: string, timeout = 5000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error(`timed out ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const folder = "Examples/Light and look";
const resources: Resource[] = [
  { key: "long", name: "toon bay (a world lit in two tones, at noon)", location: "assets", folder },
  { key: "short", name: "shapes, engine", location: "assets", folder },
];
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };
const badges = ["M"];
const detail = "changed a long while ago, by someone else";

/** The tree in a panel `width` wide, each row with a badge, a menu and a long detail. */
const shown = async (width: number) => {
  const model = createExplorerModel({
    start: top,
    resume: {
      place: top,
      view: "tree",
      filter: "",
      expanded: ["Examples", folder].map((path) => `folder:assets/${path}`),
      scrollTop: 0,
    },
  });
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:500px;display:flex`;
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <StrictMode>
        <Explorer.Root
          model={model}
          fill
          places={false}
          resources={resources}
          locations={[{ id: "assets", label: "Assets" }]}
          shelf={{ favorites: [], recent: [] }}
          onToggleFavorite={() => {}}
          onOpen={() => {}}
          badgesOf={() => badges}
          detailOf={() => detail}
          actionsOf={() => <button type="button">more</button>}
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Content />
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  await until(() => host.querySelector('[data-key="short"]') !== null, "the rows");
  const part = (key: string, name: string) =>
    host.querySelector<HTMLElement>(`[data-key="${key}"] [class*="${name}"]`)!;
  return { host, part };
};
const right = (element: Element) => element.getBoundingClientRect().right;

it.each([240, 300, 420])(
  "keeps a row's badge and actions inside a panel %i wide",
  async (width) => {
    const { host, part } = await shown(width);
    for (const key of ["long", "short"]) {
      const edge = right(host.querySelector(`[data-key="${key}"]`)!);
      const marks = host.querySelectorAll(`[data-key="${key}"] [class*="rowQuiet"]`);
      expect(marks.length).toBeGreaterThan(0);
      for (const mark of [part(key, "rowBadges"), ...marks])
        expect(right(mark)).toBeLessThanOrEqual(edge + 0.5);
    }
    expect(part("long", "rowName").getBoundingClientRect().width).toBeGreaterThan(20);
  },
);

it("cuts the detail to nothing before a letter of the name", async () => {
  const { part } = await shown(300);
  const name = part("short", "rowName");
  expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
  expect(name.getBoundingClientRect().width).toBeGreaterThan(60);
  const told = part("short", "rowDetail");
  expect(told.scrollWidth).toBeGreaterThan(told.clientWidth);
});

it("gives a detail there is room for its whole width, at the row's end beside the badge", async () => {
  const { part } = await shown(900);
  const told = part("short", "rowDetail");
  expect(told.scrollWidth).toBeLessThanOrEqual(told.clientWidth);
  const between = told.getBoundingClientRect().left - right(part("short", "rowBadges"));
  expect(between).toBeLessThan(20);
  expect(part("short", "rowBadges").getBoundingClientRect().left).toBeGreaterThan(400);
});
