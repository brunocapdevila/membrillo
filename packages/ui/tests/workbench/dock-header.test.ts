// @vitest-environment happy-dom
import "./style-scope.ts";
import {
  act,
  createElement as h,
  createContext,
  useContext,
  useState,
  StrictMode,
  type ReactNode,
} from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";
import { createDockHeaderChannel, DockPanelHeader } from "../../src/workbench/dock-header.tsx";
import { DockView } from "../../src/workbench/dock-view.tsx";
import { tabs, type Layout } from "../../src/workbench/dock.ts";

let root: Root;
let container: HTMLDivElement;
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
async function render(children: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(h(StrictMode, null, children)));
}
const Identity = createContext("outside");
function HeaderContent() {
  const name = useContext(Identity);
  const [count, setCount] = useState(0);
  return h("button", { onClick: () => setCount(count + 1) }, `${name}:${count}`);
}
function Panel({ name }: { name: string }) {
  return h(
    Identity.Provider,
    { value: name },
    h(DockPanelHeader, null, h(HeaderContent)),
    h("input", { "aria-label": `${name} body`, defaultValue: "kept" }),
  );
}
function Fixture() {
  const [layout, setLayout] = useState<Layout>({
    root: tabs("group", ["one", "two"]),
    floating: [],
  });
  return h(DockView, {
    layout,
    onLayoutChange: setLayout,
    panels: {
      one: { title: "One", render: () => h(Panel, { name: "One" }) },
      two: { title: "Two", render: () => h(Panel, { name: "Two" }) },
    },
  });
}
it("shares one header, preserves React context and keeps inactive header content mounted", async () => {
  await render(h(Fixture));
  const first = container.querySelector<HTMLElement>('[data-dock-header="one"]')!;
  const second = container.querySelector<HTMLElement>('[data-dock-header="two"]')!;
  expect(first.hidden).toBe(false);
  expect(second.hidden).toBe(true);
  expect(first.children).toHaveLength(1);
  const control = first.querySelector("button")!;
  expect(control.textContent).toBe("One:0");
  await act(async () => control.click());
  const body = container.querySelector<HTMLInputElement>('[aria-label="One body"]')!;
  body.value = "edited";
  const tab = (id: string) =>
    container
      .querySelector<HTMLElement>(`[data-panel="${id}"]`)!
      .closest<HTMLElement>('[role="tab"]')!;
  await act(async () => tab("two").click());
  expect(first.hidden).toBe(true);
  expect(second.hidden).toBe(false);
  expect(first.querySelector("button")).toBe(control);
  await act(async () => tab("one").click());
  expect(first.hidden).toBe(false);
  expect(control.textContent).toBe("One:1");
  expect(container.querySelector('[aria-label="One body"]')).toBe(body);
  expect(body.value).toBe("edited");
});
it("renders inline outside a dock without requiring a host", async () => {
  await render(h(DockPanelHeader, null, h(HeaderContent)));
  expect(container.textContent).toBe("outside:0");
  expect(container.querySelector("[data-dock-header]")).toBeNull();
});

it("ignores collection-only hosts and detaches only the live host it attached", async () => {
  await render(null);
  const channel = createDockHeaderChannel();
  const detached = document.createElement("div");
  expect(channel.attach(detached)).toBeUndefined();
  expect(channel.state.get().host).toBeNull();
  const live = document.createElement("div");
  document.body.append(live);
  const cleanup = channel.attach(live)!;
  channel.attach(detached);
  channel.attach(null);
  expect(channel.state.get().host).toBe(live);
  cleanup();
  expect(channel.state.get().host).toBeNull();
  live.remove();
});
