import { I18nProvider } from "../../src/index.ts";
import { StrictMode, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  DockPanelHeader,
  DockView,
  dockPanel,
  dockToEdge,
  floatPanel,
  type Layout,
  movePanel,
  type PanelSpec,
  removePanel,
  split,
  tabs,
  toggleMaximizedGroup,
} from "../../src/workbench/index.ts";

/**
 * A panel is drawn once, whatever becomes of the layout: its element, its state, its scrolling,
 * its focus and its composed header stay as it is maximised, moved, split off and floated.
 */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const settle = () => new Promise((done) => setTimeout(done, 60));

const start: Layout = {
  root: split("all", "row", [
    { ...tabs("side", ["tree"]), basis: 200 },
    split("right", "column", [tabs("main", ["view", "notes"]), tabs("below", ["log"])]),
  ]),
  floating: [],
};

async function shown() {
  /** Panels drawn and gone, by name: what a remount would add to. */
  const drawn: string[] = [];
  const gone: string[] = [];
  function Content({ name }: { name: string }) {
    const [count, setCount] = useState(0);
    useEffect(() => {
      drawn.push(name);
      return () => void gone.push(name);
    }, [name]);
    return (
      <>
        <DockPanelHeader>
          <button data-header={name} onClick={() => setCount(count + 1)}>
            {name} {count}
          </button>
        </DockPanelHeader>
        <div data-scroller={name} style={{ height: 80, overflow: "auto" }}>
          <div style={{ height: 2000 }} />
        </div>
        <input aria-label={name} />
        <div style={{ height: 1500 }} />
      </>
    );
  }
  const spec = (title: string): PanelSpec => ({ title, render: () => <Content name={title} /> });
  const panels = { tree: spec("tree"), view: spec("view"), notes: spec("notes"), log: spec("log") };
  let change: (next: (layout: Layout) => Layout) => void;
  let layout = start;
  function Page() {
    const [now, setNow] = useState(start);
    change = setNow;
    layout = now;
    return <DockView layout={now} onLayoutChange={setNow} panels={panels} />;
  }
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 900px; height: 600px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <StrictMode>
      <I18nProvider locale="en-GB">
        <Page />
      </I18nProvider>
    </StrictMode>,
  );
  await expect.poll(() => drawn.includes("log")).toBe(true);
  await settle();
  drawn.length = gone.length = 0;
  const of = <T extends HTMLElement>(selector: string) => host!.querySelector<T>(selector)!;
  return {
    drawn,
    gone,
    layout: () => layout,
    to: async (next: (layout: Layout) => Layout) => {
      change(next);
      await settle();
    },
    input: (name: string) => of<HTMLInputElement>(`input[aria-label="${name}"]`),
    scroller: (name: string) => of(`[data-scroller="${name}"]`),
    header: (name: string) => of<HTMLButtonElement>(`[data-header="${name}"]`),
    /** What scrolls the whole panel. */
    element: (name: string) =>
      of(`[data-scroller="${name}"]`).closest<HTMLElement>("[role=tabpanel]")!,
    group: (id: string) => of(`[data-dock-group="${id}"]`),
  };
}

const rect = { x: 100, y: 80, width: 300, height: 260 };
const changes: [string, (layout: Layout) => Layout][] = [
  ["maximised", (layout) => toggleMaximizedGroup(layout, "main")],
  ["restored", (layout) => toggleMaximizedGroup(layout, "main")],
  ["moved to another group", (layout) => movePanel(layout, "view", "below", "center")],
  ["split off beside it", (layout) => movePanel(layout, "view", "below", "right")],
  ["docked along an edge", (layout) => dockToEdge(layout, "view", "main", "top")],
  ["floated", (layout) => floatPanel(layout, "view", rect)],
  ["docked again", (layout) => dockPanel(layout, "view")],
];

it("a panel is the same one, as it was, through every change of the layout", async () => {
  const { to, input, scroller, header, element, drawn, gone } = await shown();
  await userEvent.click(header("view"));
  expect(header("view").textContent).toBe("view 1");
  const before = { input: input("view"), header: header("view") };
  before.input.value = "typed";
  scroller("view").scrollTop = 333;
  element("view").scrollTop = 44;
  before.input.focus({ preventScroll: true });
  for (const [name, change] of changes) {
    await to(change);
    expect(input("view"), name).toBe(before.input);
    expect(header("view"), name).toBe(before.header);
    expect(header("view").textContent, name).toBe("view 1");
    expect(header("view").getBoundingClientRect().width, name).toBeGreaterThan(0);
    expect(input("view").value, name).toBe("typed");
    expect(scroller("view").scrollTop, name).toBe(333);
    expect(element("view").scrollTop, name).toBe(44);
    expect(document.activeElement, name).toBe(before.input);
  }
  expect(drawn).toEqual([]);
  expect(gone).toEqual([]);
});

it("a group maximised fills the dock, the others out of sight and as they were", async () => {
  const { to, group, scroller, gone } = await shown();
  const widths = () => ["side", "main", "below"].map((id) => group(id).offsetWidth);
  const before = widths();
  scroller("log").scrollTop = 222;
  await to((layout) => toggleMaximizedGroup(layout, "main"));
  expect(group("main").offsetWidth).toBeGreaterThan(850);
  expect(group("main").offsetHeight).toBeGreaterThan(550);
  expect(group("side").offsetParent).toBeNull();
  expect(group("below").offsetParent).toBeNull();
  expect(host!.querySelector("[role=separator]")).toBeNull();
  await to((layout) => toggleMaximizedGroup(layout, "main"));
  expect(widths()).toEqual(before);
  expect(scroller("log").scrollTop).toBe(222);
  expect(gone).toEqual([]);
});

it("a panel closed goes, the others stay", async () => {
  const { to, drawn, gone } = await shown();
  await to((layout) => removePanel(layout, "view"));
  expect(gone).toEqual(["view"]);
  expect(drawn).toEqual([]);
});

it("a press in a window's panel brings the window to the front", async () => {
  const { to, layout, input, scroller, gone } = await shown();
  scroller("view").scrollTop = 333;
  await to((now) => floatPanel(now, "view", rect));
  await to((now) => floatPanel(now, "log", { ...rect, x: 450 }));
  const front = () => layout().floating.at(-1)!.root;
  expect(front()).toMatchObject({ panels: ["log"] });
  await userEvent.click(input("view"));
  await settle();
  expect(front()).toMatchObject({ panels: ["view"] });
  expect(document.activeElement).toBe(input("view"));
  expect(scroller("view").scrollTop).toBe(333);
  expect(gone).toEqual([]);
});
