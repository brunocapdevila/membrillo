// @vitest-environment happy-dom
import "./style-scope.ts";
import { act, createElement as h, StrictMode, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vite-plus/test";
import { DockView } from "../../src/workbench/dock-view.tsx";
import { tabs, type Layout } from "../../src/workbench/dock.ts";
import { createWindowStore, open, WindowLayer } from "../../src/workbench/window-layer.tsx";

let root: Root;
let container: HTMLDivElement;
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
  // React writes what a boundary caught to the console: kept quiet here, read where it matters.
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});
async function render(children: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(h(StrictMode, null, children)));
}

/** Whether the panel draws or throws: a switch the test turns. */
const broken = { now: true };
function Fragile() {
  if (broken.now) throw new Error("the scene's columns are missing");
  return h("p", null, "drawn");
}

function Fixture({
  onPanelError,
}: {
  onPanelError?: Parameters<typeof DockView>[0]["onPanelError"];
}) {
  const [layout, setLayout] = useState<Layout>({
    root: tabs("group", ["fragile", "steady"]),
    floating: [],
  });
  return h(DockView, {
    layout,
    onLayoutChange: setLayout,
    panels: {
      fragile: { title: "Scene", render: () => h(Fragile) },
      steady: { title: "Library", render: () => h("p", null, "the library") },
    },
    onPanelError,
  });
}

it("stops a panel that throws alone, saying what happened, and tells the app", async () => {
  broken.now = true;
  const heard: [string, string][] = [];
  await render(
    h(Fixture, {
      onPanelError: (panel, error) => heard.push([panel, (error as Error).message]),
    }),
  );
  const failed = container.querySelector('[data-panel-failed="fragile"]')!;
  expect(failed.getAttribute("role")).toBe("alert");
  expect(failed.textContent).toContain("Scene stopped working.");
  expect(failed.textContent).toContain("the scene's columns are missing");
  // The other panel is drawn: the dock went on.
  expect(container.textContent).toContain("the library");
  expect(heard.at(-1)).toEqual(["fragile", "the scene's columns are missing"]);
});

it("stops a panel alone when what it throws has no words of its own", async () => {
  function Unprintable(): never {
    throw Object.create(null) as unknown;
  }
  let escaped: unknown;
  await render(
    h(DockView, {
      layout: { root: tabs("group", ["fragile", "steady"]), floating: [] },
      onLayoutChange: () => {},
      panels: {
        fragile: { title: "Scene", render: () => h(Unprintable) },
        steady: { title: "Library", render: () => h("p", null, "the library") },
      },
    }),
  ).catch((error: unknown) => (escaped = error));
  expect(escaped).toBeUndefined();
  expect(container.querySelector('[data-panel-failed="fragile"]')!.textContent).toContain(
    "[object Object]",
  );
  expect(container.textContent).toContain("the library");
});

it("draws the panel again on Try again, once what broke it is mended", async () => {
  broken.now = true;
  await render(h(Fixture));
  broken.now = false;
  const again = [...container.querySelectorAll("button")].find(
    (button) => button.textContent === "Try again",
  )!;
  await act(async () => again.click());
  expect(container.querySelector("[data-panel-failed]")).toBeNull();
  expect(container.textContent).toContain("drawn");
});

it("stops a floating window whose content throws alone", async () => {
  const store = createWindowStore();
  const heard: string[] = [];
  open(store, { id: "bad", title: "Preview", x: 0, y: 0, width: 200, height: 100 });
  open(store, { id: "good", title: "Notes", x: 10, y: 10, width: 200, height: 100 });
  await render(
    h(WindowLayer, {
      store,
      render: (id) => {
        if (id === "bad") throw new Error("no device");
        return h("p", null, "the notes");
      },
      onError: (window) => heard.push(window),
    }),
  );
  expect(container.querySelector('[data-panel-failed="bad"]')!.textContent).toContain(
    "Preview stopped working.",
  );
  expect(container.textContent).toContain("the notes");
  expect(heard).toContain("bad");
});
