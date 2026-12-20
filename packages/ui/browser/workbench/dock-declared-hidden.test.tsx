import { I18nProvider } from "../../src/index.ts";
import { Activity, type ReactNode, Suspense, use, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  activate,
  Dock,
  type DockProps,
  type Layout,
  split,
  tabs,
} from "../../src/workbench/index.ts";

/** A `Dock.Panel` that takes over the id of one React has only hidden, and what a panel's actions keep. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const settle = () => wait(100);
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

const alone: Layout = { root: tabs("main", ["view"]), floating: [] };

/** An input whose text is React state: what a panel's content keeps or loses. */
function Field({ name }: { name: string }) {
  const [text, setText] = useState("");
  return <input aria-label={name} value={text} onChange={(event) => setText(event.target.value)} />;
}
const field = (name: string) => of<HTMLInputElement>(`input[aria-label=${name}]`);
/** Which of the named fields the user sees in the main group. */
const seen = (...names: string[]) =>
  names.filter((name) => {
    const input = field(name);
    return !!input?.closest("[data-dock-group=main]") && input.checkVisibility();
  });

let show: (which: "a" | "b") => void;
function TwoTrees() {
  const [which, setWhich] = useState<"a" | "b">("a");
  show = setWhich;
  return (
    <>
      {(["a", "b"] as const).map((name) => (
        <Activity key={name} mode={which === name ? "visible" : "hidden"}>
          <Dock.Panel id="view" title={`View ${name}`}>
            <Field name={name} />
          </Dock.Panel>
        </Activity>
      ))}
    </>
  );
}

it("of two Activity trees with a panel of one id, the one visible shows", async () => {
  await draw(
    <Kept from={alone}>
      <TwoTrees />
    </Kept>,
  );
  expect(seen("a", "b"), "at first").toEqual(["a"]);
  await userEvent.fill(field("a")!, "typed in a");

  show("b");
  await wait(300);
  expect.soft(seen("a", "b"), "once b is the visible one").toEqual(["b"]);
  expect.soft(of("[data-panel=view]")?.textContent, "the tab").toContain("View b");

  show("a");
  await wait(300);
  expect.soft(seen("a", "b"), "a visible again").toEqual(["a"]);
  expect.soft(field("a")?.value, "what was typed in a").toBe("typed in a");

  show("b");
  await wait(300);
  expect.soft(seen("a", "b"), "b visible again").toEqual(["b"]);
});

it("a Suspense fallback's panel shows in the place of the one that waits", async () => {
  let load!: (waiting: Promise<string>) => void;
  let loaded!: () => void;
  function Sibling() {
    const [waiting, setWaiting] = useState<Promise<string>>();
    load = setWaiting;
    if (waiting) use(waiting);
    return null;
  }
  await draw(
    <Kept from={alone}>
      <Suspense
        fallback={
          <Dock.Panel id="view" title="Loading">
            <Field name="loading" />
          </Dock.Panel>
        }
      >
        <Dock.Panel id="view" title="View">
          <Field name="content" />
        </Dock.Panel>
        <Sibling />
      </Suspense>
    </Kept>,
  );
  expect(seen("content", "loading"), "at first").toEqual(["content"]);
  await userEvent.fill(field("content")!, "typed");

  load(new Promise((done) => (loaded = () => done("loaded"))));
  await wait(600);
  expect.soft(seen("content", "loading"), "while it waits").toEqual(["loading"]);
  expect.soft(of("[data-panel=view]")?.textContent, "the tab").toContain("Loading");

  loaded();
  await wait(600);
  expect.soft(seen("content", "loading"), "once loaded").toEqual(["content"]);
  expect.soft(field("content")?.value, "what was typed").toBe("typed");
  expect.soft(of("[data-panel=view]")?.textContent, "the tab once loaded").toContain("View");
});

it("a kept panel's actions keep their state while another tab of its group is chosen", async () => {
  await draw(
    <Kept
      from={{
        root: split("all", "row", [tabs("main", ["tree", "notes"]), tabs("other", ["view"])]),
        floating: [],
      }}
    >
      <Dock.Panel id="tree" title="Tree" whenHidden="keep" actions={<Field name="filter" />}>
        <Field name="content" />
      </Dock.Panel>
      <Dock.Panel id="notes" title="Notes">
        notes
      </Dock.Panel>
      <Dock.Panel id="view" title="View">
        view
      </Dock.Panel>
    </Kept>,
  );
  expect(seen("filter", "content"), "at first").toEqual(["filter", "content"]);
  await userEvent.fill(field("filter")!, "typed");
  await userEvent.fill(field("content")!, "typed");

  change((layout) => activate(layout, "notes"));
  await settle();
  expect(seen("filter", "content"), "behind another tab").toEqual([]);

  change((layout) => activate(layout, "tree"));
  await settle();
  expect(seen("filter", "content"), "chosen again").toEqual(["filter", "content"]);
  expect(field("content")!.value, "the panel's own content").toBe("typed");
  expect(field("filter")!.value, "its actions").toBe("typed");
});
