import { I18nProvider } from "../../src/index.ts";
import { type ReactNode, Suspense, use, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  activate,
  addPanel,
  Dock,
  DockPanelHeader,
  type DockProps,
  DockView,
  type Layout,
  removePanel,
  split,
  tabs,
  toggleFoldedGroup,
} from "../../src/workbench/index.ts";
import { settled } from "./settled.ts";

/** What `Dock.Panel`s keep as React hides them, hands their id over, or their dock puts them out of sight. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const settle = () => settled();
const of = <T extends HTMLElement>(selector: string) => host!.querySelector<T>(selector);

async function draw(children: ReactNode) {
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 900px; height: 600px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  root.render(<I18nProvider locale="en-GB">{children}</I18nProvider>);
  await settle();
}

let change: (next: (layout: Layout) => Layout) => void;
function Kept({ from, ...props }: { from: Layout } & Omit<DockProps, "layout" | "onLayoutChange">) {
  const [layout, setLayout] = useState(from);
  change = setLayout;
  return <Dock {...props} layout={layout} onLayoutChange={setLayout} />;
}
const to = async (next: (layout: Layout) => Layout) => {
  change(next);
  await settle();
};

const side: Layout = {
  root: split("all", "row", [tabs("side", ["tree", "notes"]), tabs("main", ["view"])]),
  floating: [],
};
const plain = (...ids: string[]) =>
  ids.map((id) => (
    <Dock.Panel key={id} id={id} title={id}>
      <p data-content={id}>{id}</p>
    </Dock.Panel>
  ));

it("a dock nested in a panel that pauses keeps its panels while another tab is chosen", async () => {
  const inner: Layout = { root: tabs("inner", ["part"]), floating: [] };
  await draw(
    <Kept from={side}>
      <Dock.Panel id="tree" title="Tree" whenHidden="pause">
        <input aria-label="beside" />
        <Dock layout={inner} onLayoutChange={() => {}}>
          <Dock.Panel id="part" title="Part">
            <input aria-label="part" />
          </Dock.Panel>
        </Dock>
      </Dock.Panel>
      {plain("notes", "view")}
    </Kept>,
  );
  const beside = of<HTMLInputElement>("input[aria-label=beside]")!;
  const part = of<HTMLInputElement>("input[aria-label=part]")!;
  beside.value = part.value = "typed";
  await to((layout) => activate(layout, "notes"));
  await to((layout) => activate(layout, "tree"));
  expect(of("input[aria-label=beside]"), "the pausing panel's own input").toBe(beside);
  expect(of<HTMLInputElement>("input[aria-label=part]")?.value, "the nested panel's").toBe("typed");
  expect(of("input[aria-label=part]")).toBe(part);
});

it("a panel that suspends leaves the others of its dock as they were", async () => {
  let load!: (waiting: Promise<string>) => void;
  function LazyView() {
    const [waiting, setWaiting] = useState<Promise<string>>();
    load = setWaiting;
    return <p data-content="view">{waiting ? use(waiting) : "nothing yet"}</p>;
  }
  let fallbacks = 0;
  function Fallback() {
    useEffect(() => void fallbacks++, []);
    return <p data-fallback />;
  }
  await draw(
    <Suspense fallback={<Fallback />}>
      <Kept from={side}>
        <Dock.Panel id="tree" title="Tree">
          <input aria-label="tree" />
        </Dock.Panel>
        {plain("notes")}
        <Dock.Panel id="view" title="View">
          <LazyView />
        </Dock.Panel>
      </Kept>
    </Suspense>,
  );
  const tree = of<HTMLInputElement>("input[aria-label=tree]")!;
  tree.value = "typed";
  load(wait(300).then(() => "loaded"));
  await wait(1500);
  expect(of<HTMLInputElement>("input[aria-label=tree]")?.value, "its sibling's input").toBe(
    "typed",
  );
  expect(of("input[aria-label=tree]")).toBe(tree);
  expect(of("[data-content=view]")?.textContent).toBe("loaded");
  expect(fallbacks).toBe(1);
});

it("a panel whose content suspends at first shows the fallback once, and then itself", async () => {
  const waiting = wait(1500).then(() => "loaded");
  const LazyView = () => <p data-content="view">{use(waiting)}</p>;
  let fallbacks = 0;
  function Fallback() {
    useEffect(() => void fallbacks++, []);
    return <p data-fallback />;
  }
  const trees = new Set<Element>();
  await draw(
    <Suspense fallback={<Fallback />}>
      <Kept from={side}>
        <Dock.Panel id="tree" title="Tree">
          <p ref={(element) => void (element && trees.add(element))} />
        </Dock.Panel>
        {plain("notes")}
        <Dock.Panel id="view" title="View">
          <LazyView />
        </Dock.Panel>
      </Kept>
    </Suspense>,
  );
  await wait(1300);
  const whileWaiting = fallbacks;
  await wait(1200);
  expect(of("[data-content=view]")?.textContent).toBe("loaded");
  expect({ whileWaiting, fallbacks, trees: trees.size }).toEqual({
    whileWaiting: 1,
    fallbacks: 1,
    trees: 1,
  });
});

const ReadView = () => (
  <Dock.Panel id="view" title="View">
    <p data-content="read" />
  </Dock.Panel>
);
const EditView = () => (
  <Dock.Panel id="view" title="View">
    <p data-content="edit" />
  </Dock.Panel>
);
let edit: (editing: boolean) => void;
it.each([
  ["another component", (editing: boolean) => (editing ? <EditView /> : <ReadView />)],
  [
    "another key",
    (editing: boolean) => (
      <Dock.Panel key={String(editing)} id="view" title="View">
        <p data-content={editing ? "edit" : "read"} />
      </Dock.Panel>
    ),
  ],
])("a panel's id taken over by %s shows the new panel", async (_, view) => {
  function Either() {
    const [editing, setEditing] = useState(false);
    edit = setEditing;
    return view(editing);
  }
  await draw(
    <Kept from={side}>
      {plain("tree", "notes")}
      <Either />
    </Kept>,
  );
  expect(of("[data-dock-group=main] [data-content=read]")).not.toBeNull();
  edit(true);
  await wait(300);
  expect(of("[data-panel=view]"), "its tab").not.toBeNull();
  expect(of("[data-content=read]")).toBeNull();
  expect(of("[data-dock-group=main] [data-content=edit]"), "the new panel").not.toBeNull();
});

const help = <button data-act>Help</button>;
function Specs() {
  const [layout, setLayout] = useState(side);
  change = setLayout;
  const panels = Object.fromEntries(
    ["tree", "notes", "view"].map((id) => [
      id,
      { title: id, render: () => id, ...(id === "tree" && { actions: help }) },
    ]),
  );
  return <DockView layout={layout} onLayoutChange={setLayout} panels={panels} />;
}
it.each([
  ["DockView", <Specs />],
  [
    "Dock.Panel",
    <Kept from={side}>
      <Dock.Panel id="tree" title="tree" actions={help}>
        tree
      </Dock.Panel>
      {plain("notes", "view")}
    </Kept>,
  ],
])("%s: the actions of a tab no longer active are out of the keyboard's way", async (_, dock) => {
  await draw(
    <>
      <button data-before>before</button>
      {dock}
    </>,
  );
  expect(of("[data-dock-group=side] [data-act]")).not.toBeNull();
  await to((layout) => activate(layout, "notes"));
  of("[data-before]")!.focus();
  const reached: string[] = [];
  for (let i = 0; i < 12; i++) {
    await userEvent.keyboard("{Tab}");
    const at = document.activeElement!;
    if (at.matches("[data-act]"))
      reached.push(at.closest("[data-dock-parking]") ? "Help, parked" : "Help");
  }
  expect(reached).toEqual([]);
});

it("a folded group is its titles alone, without the header its panel composes", async () => {
  await draw(
    <Kept
      foldable
      from={{
        root: split("all", "column", [tabs("side", ["tree"]), tabs("main", ["view"])]),
        floating: [],
      }}
    >
      <Dock.Panel id="tree" title="Tree">
        <DockPanelHeader>
          <span data-composed>composed</span>
        </DockPanelHeader>
        tree
      </Dock.Panel>
      {plain("view")}
    </Kept>,
  );
  const inSight = () => ({
    tab: of("[data-dock-group=side] [data-panel=tree]")?.checkVisibility(),
    composed: of("[data-dock-group=side] span[data-composed]")?.checkVisibility(),
  });
  expect(inSight()).toEqual({ tab: true, composed: true });
  await to((layout) => toggleFoldedGroup(layout, "side"));
  expect(of("[data-dock-group=side][data-folded]")).not.toBeNull();
  expect(inSight()).toEqual({ tab: true, composed: false });
});

it("a panel closed and opened again shows its content", async () => {
  // As it is published: the React Compiler keeps what it can between two renders.
  expect(Dock.Panel.toString()).toMatch(/\$\[\d+\]/);
  let change!: (next: (layout: Layout) => Layout) => void;
  function Page() {
    const [layout, setLayout] = useState<Layout>({
      root: split("all", "row", [tabs("side", ["tree", "notes"], "notes"), tabs("main", ["view"])]),
      floating: [],
    });
    change = setLayout;
    return (
      <Dock layout={layout} onLayoutChange={setLayout}>
        {["tree", "notes", "view"].map((id) => (
          <Dock.Panel key={id} id={id} title={id}>
            <p data-content={id}>{id}</p>
          </Dock.Panel>
        ))}
      </Dock>
    );
  }
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 900px; height: 600px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Page />
    </I18nProvider>,
  );
  await settle();
  const inSide = () => host!.querySelector(`[data-dock-group=side] [data-content=notes]`);
  expect(inSide(), "shown at first").not.toBeNull();
  change((layout) => removePanel(layout, "notes"));
  await settle();
  expect(host.querySelector("[data-panel=notes]"), "its tab once closed").toBeNull();
  change((layout) => addPanel(layout, "notes", "side"));
  await settle();
  expect(host.querySelector("[data-panel=notes]"), "its tab once opened again").not.toBeNull();
  expect(inSide(), "its content once opened again").not.toBeNull();
});
