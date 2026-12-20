import { I18nProvider } from "../../src/index.ts";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  addPanel,
  DockView,
  type DockViewProps,
  type Layout,
  split,
  tabs,
  toggleMaximizedGroup,
} from "../../src/workbench/index.ts";

/** What a panel drawn in an element of its own (`panel-elements.ts`) must not change for who uses the dock. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const settle = (ms = 60) => new Promise((done) => setTimeout(done, ms));

type Options = Omit<DockViewProps, "layout" | "onLayoutChange" | "panels">;

/** A dock 900 by 600 of these contents, each panel named by its id. */
async function shown(
  start: Layout,
  contents: Record<string, ReactNode>,
  { attached = true, ...options }: Options & { attached?: boolean } = {},
) {
  const panels = Object.fromEntries(
    Object.entries(contents).map(([id, content]) => [id, { title: id, render: () => content }]),
  );
  let change: (next: (layout: Layout) => Layout) => void;
  function Page() {
    const [now, setNow] = useState(start);
    change = setNow;
    return <DockView {...options} layout={now} onLayoutChange={setNow} panels={panels} />;
  }
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 900px; height: 600px; display: flex";
  if (attached) document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <I18nProvider locale="en-GB">
        <Page />
      </I18nProvider>,
    ),
  );
  if (!attached) document.body.append(host);
  await settle();
  const of = (selector: string) => host!.querySelector<HTMLElement>(selector);
  return {
    of,
    to: async (next: (layout: Layout) => Layout) => {
      change(next);
      await settle();
    },
    /** A panel's content, by its `data-content`; none while it is not on the page. */
    content: (name: string) => of(`[data-content="${name}"]`),
    group: (id: string) => of(`[data-dock-group="${id}"]`)!,
    tab: (id: string) => of(`[role=tab] [data-panel="${id}"]`)!.closest<HTMLElement>("[role=tab]")!,
  };
}

/** Content taller than its panel. */
const tall = (name: string, inside?: ReactNode) => (
  <div data-content={name} style={{ height: 3000 }}>
    {name}
    {inside}
  </div>
);
/** Content as tall as its panel. */
const full = (name: string) => <div data-content={name} style={{ height: "100%" }} />;

/** Which keys scroll `content`, whatever it is that scrolls: each waited for, then left to come to rest. */
async function scrolledBy(content: HTMLElement) {
  const top = () => content.getBoundingClientRect().top;
  const by: Record<string, boolean> = {};
  for (const key of ["PageDown", "ArrowDown"]) {
    const before = top();
    await userEvent.keyboard(`{${key}}`);
    for (let waited = 0; waited < 1500 && top() >= before; waited += 50) await settle(50);
    by[key] = top() < before;
    for (let last = NaN; last !== top(); await settle(200)) last = top();
  }
  return by;
}
const bothScroll = { PageDown: true, ArrowDown: true };

/** This browser's keys, sent by the test, do scroll what has focus and scrolls. */
async function expectKeysToScroll() {
  const box = document.createElement("div");
  box.tabIndex = 0;
  box.style.cssText = "height: 200px; width: 200px; overflow: auto";
  const inside = box.appendChild(document.createElement("div"));
  inside.style.height = "3000px";
  document.body.append(box);
  box.focus();
  expect(await scrolledBy(inside), "a plain scroller").toEqual(bothScroll);
  box.remove();
}

/** The element that scrolls a panel's content. */
function scrollerOf(content: HTMLElement) {
  let at = content.parentElement!;
  while (getComputedStyle(at).overflowY !== "auto") at = at.parentElement!;
  return at;
}

it("keys scroll a panel with nothing tabbable, reached by Tab", async () => {
  await expectKeysToScroll();
  const { tab, content } = await shown(
    { root: tabs("main", ["view"]), floating: [] },
    { view: tall("view") },
  );
  tab("view").focus();
  for (let i = 0; i < 4 && document.activeElement?.role !== "tabpanel"; i++)
    await userEvent.keyboard("{Tab}");
  expect(document.activeElement?.role).toBe("tabpanel");
  expect(await scrolledBy(content("view")!)).toEqual(bothScroll);
});

it("keys scroll a sidebar's panel reached by F6", async () => {
  await expectKeysToScroll();
  const { tab, content } = await shown(
    {
      root: split("all", "row", [
        { ...tabs("side", ["tree"]), basis: 300 },
        tabs("main", ["view"]),
      ]),
      floating: [],
    },
    { tree: tall("tree", <button>inside</button>), view: tall("view") },
    { sidebars: [{ id: "side", panels: ["tree"] }] },
  );
  tab("view").focus();
  await userEvent.keyboard("{F6}");
  expect(document.activeElement?.role).toBe("tabpanel");
  expect(document.activeElement?.contains(content("tree"))).toBe(true);
  expect(await scrolledBy(content("tree")!)).toEqual(bothScroll);
});

const column = (): Layout => ({
  root: split("all", "column", [tabs("top", ["a"]), tabs("below", ["b"])]),
  floating: [],
});
const ab = { a: full("a"), b: full("b") };
const maximize = (layout: Layout) => toggleMaximizedGroup(layout, "top");

it("a section maximised fills the dock", async () => {
  const { to, group, content } = await shown(column(), ab, { variant: "sections" });
  await to(maximize);
  expect(group("top").offsetHeight).toBeGreaterThan(550);
  expect(content("a")!.offsetHeight).toBeGreaterThan(500);
});

it("a maximised group has no fold, and cannot leave the dock blank", async () => {
  const { to, group, content } = await shown(column(), ab, { foldable: true });
  await to(maximize);
  expect(content("a")!.offsetHeight).toBeGreaterThan(500);
  const fold = group("top").querySelector("[data-fold]");
  if (fold) await userEvent.click(fold);
  await settle();
  const height = content("a")!.offsetHeight;
  expect({ fold: !!fold, blank: height < 500 }).toEqual({ fold: false, blank: false });
});

it("a click on a maximised section's heading does not fold it", async () => {
  const { to, group, content, tab } = await shown(
    column(),
    { a: tall("a"), b: tall("b") },
    { variant: "sections", foldable: true },
  );
  await to(maximize);
  expect(content("a")!.offsetHeight).toBe(3000);
  await userEvent.click(tab("a").querySelector("[data-panel]")!);
  await settle();
  expect(group("top").dataset.folded).toBeUndefined();
  expect(content("a")!.offsetHeight).toBe(3000);
});

it("a folded group maximised shows its panel", async () => {
  const { group, content } = await shown(column(), ab, { foldable: true });
  await userEvent.click(group("top").querySelector("[data-fold]")!);
  await settle();
  expect(content("a")!.offsetHeight).toBe(0);
  await userEvent.click(group("top").querySelector('[aria-label="Maximise group"]')!);
  await settle();
  expect(group("top").offsetHeight).toBeGreaterThan(550);
  expect(content("a")!.offsetHeight).toBeGreaterThan(500);
});

it("a dock first drawn out of the document shows its panels once it is in it", async () => {
  const { to, content, group } = await shown(column(), ab, { attached: false });
  const height = () => content("a")?.offsetHeight ?? "not on the page";
  expect(group("top").offsetHeight).toBeGreaterThan(200);
  const first = height();
  await to(maximize);
  const maximized = height();
  await to(maximize);
  const some = expect.toSatisfy((h: unknown) => Number(h) > 200);
  expect({ first, maximized, restored: height() }).toEqual({
    first: some,
    maximized: some,
    restored: some,
  });
});

const three = (): Layout => ({ root: tabs("main", ["view", "notes", "log"]), floating: [] });
const threeTall = { view: tall("view"), notes: tall("notes"), log: tall("log") };

it("a panel closed and opened again starts at its top", async () => {
  const { to, content, tab } = await shown(three(), threeTall);
  scrollerOf(content("view")!).scrollTop = 333;
  expect(scrollerOf(content("view")!).scrollTop).toBe(333);
  await settle();
  tab("view").focus();
  await userEvent.keyboard("{Delete}");
  await settle();
  expect(content("view")).toBeNull();
  await to((layout) => addPanel(layout, "view", "main"));
  expect(content("view")!.offsetHeight).toBe(3000);
  const moveBefore = "moveBefore" in Element.prototype;
  expect(scrollerOf(content("view")!).scrollTop, `moveBefore: ${moveBefore}`).toBe(0);
});

it("a closed panel leaves nothing in the dock", async () => {
  const { of, tab } = await shown(three(), threeTall);
  /** What waits in the parking: how many nodes each element there holds. */
  const parked = () =>
    [...(of("[data-dock-parking]")?.children ?? [])].map((element) => element.childNodes.length);
  const left = [parked()];
  for (const panel of ["view", "notes"]) {
    tab(panel).focus();
    await userEvent.keyboard("{Delete}");
    await settle();
    left.push(parked());
  }
  expect(left).toEqual([[], [], []]);
});
