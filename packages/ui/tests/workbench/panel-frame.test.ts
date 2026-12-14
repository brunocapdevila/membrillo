// @vitest-environment happy-dom
import "./style-scope.ts";
import { act, createElement as h, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";
import { PanelBody, PanelFrame, PanelHelp } from "../../src/workbench/panel-frame.tsx";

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
const section = () => container.querySelector("section")!;
/** A frame over `children`, which its props require. */
const frame = (
  props: Omit<Parameters<typeof PanelFrame>[0], "children">,
  ...children: ReactNode[]
) => h(PanelFrame, { ...props, children: children.length === 1 ? children[0] : children });

it("names the panel, and draws no bar when it has no controls", async () => {
  await render(frame({ label: "Runs" }, h("p", null, "five runs")));
  expect(section().getAttribute("aria-label")).toBe("Runs");
  // Only the body: the children are inside it, padded.
  expect(section().children).toHaveLength(1);
  expect(section().firstElementChild!.textContent).toBe("five runs");
});

it("draws the bar for controls alone, and for an end alone", async () => {
  await render(frame({ label: "Runs", controls: h("span", null, "newest") }, h("p", null, "rows")));
  expect(section().children).toHaveLength(2);
  expect(section().firstElementChild!.textContent).toBe("newest");
  await act(async () =>
    root.render(frame({ label: "Runs", end: h("button", null, "Sweep") }, h("p", null, "rows"))),
  );
  const bar = section().firstElementChild!;
  expect(section().children).toHaveLength(2);
  // The end sits in a part of its own, which the bar pushes to its far side.
  expect(bar.children).toHaveLength(1);
  expect(bar.firstElementChild!.querySelector("button")!.textContent).toBe("Sweep");
});

it("puts controls before the end in the bar", async () => {
  await render(
    frame(
      { label: "Runs", controls: h("span", null, "newest"), end: h("button", null, "Sweep") },
      h("p", null, "rows"),
    ),
  );
  expect(section().firstElementChild!.textContent).toBe("newestSweep");
});

it("lets a bodyless panel's children fill it, and pad one part themselves", async () => {
  await render(frame({ label: "Runs" }, h("p", { id: "padded" }, "rows")));
  const padded = section().className;
  const body = section().firstElementChild!.className;
  await act(async () =>
    root.render(
      frame(
        { label: "Runs", bodyless: true },
        h("p", { id: "notice", key: "notice" }, "nothing yet"),
        h(PanelBody, { key: "body", children: h("p", null, "rows") }),
      ),
    ),
  );
  // The children are the section's own, with one more class on it: the one that fills.
  expect(section().firstElementChild!.id).toBe("notice");
  expect(section().className.startsWith(`${padded} `)).toBe(true);
  // PanelBody is the body a padded panel has.
  expect(section().lastElementChild!.className).toBe(body);
});

it("is a ? named after its panel, opening what the panel shows and what to try", async () => {
  await render(
    h(PanelHelp, {
      panel: "Blobs",
      text: {
        shows: "The files kept.",
        tries: [
          { try: "Remove an image", see: "Its blob stays." },
          { try: "Grace window 0 s", see: "Dropped at once." },
        ],
      },
    }),
  );
  const button = container.querySelector("button")!;
  expect(button.getAttribute("aria-label")).toBe("About Blobs");
  expect(button.textContent).toBe("?");
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  await act(async () => button.click());
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.querySelector("p")!.textContent).toBe("The files kept.");
  expect([...dialog.querySelectorAll("dt")].map((each) => each.textContent)).toEqual([
    "Remove an image",
    "Grace window 0 s",
  ]);
  expect([...dialog.querySelectorAll("dd")].map((each) => each.textContent)).toEqual([
    "Its blob stays.",
    "Dropped at once.",
  ]);
});
