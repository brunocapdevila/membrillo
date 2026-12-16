// @vitest-environment happy-dom
import { act, createElement as h, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";
import "./workbench/style-scope.ts";
import {
  IconRail,
  IconRailItem,
  IconRailSeparator,
  IconRailSpacer,
} from "../src/navigation/icon-rail.tsx";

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
const icon = h("svg", { "aria-hidden": true });
const button = (name: string) =>
  container.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;

it("is a vertical toolbar by its name, each item a button named by its label", async () => {
  await render(
    h(
      IconRail,
      { "aria-label": "Views" },
      h(IconRailItem, { label: "Library", icon }),
      h(IconRailItem, { label: "Help", icon }),
    ),
  );
  const rail = container.querySelector('[role="toolbar"]')!;
  expect(rail.getAttribute("aria-label")).toBe("Views");
  expect(rail.getAttribute("aria-orientation")).toBe("vertical");
  expect([...rail.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"))).toEqual([
    "Library",
    "Help",
  ]);
});

it("says a switch is on or off, a panel's item shown or hidden, and a plain button neither", async () => {
  await render(
    h(
      IconRail,
      { "aria-label": "Views" },
      h(IconRailItem, { label: "Grid", icon, pressed: true }),
      h(IconRailItem, { label: "Snap", icon, pressed: false }),
      h(IconRailItem, { label: "Library", icon, expanded: true }),
      h(IconRailItem, { label: "Settings", icon }),
    ),
  );
  expect(button("Grid").getAttribute("aria-pressed")).toBe("true");
  expect(button("Snap").getAttribute("aria-pressed")).toBe("false");
  expect(button("Library").getAttribute("aria-expanded")).toBe("true");
  expect(button("Settings").hasAttribute("aria-pressed")).toBe(false);
  expect(button("Settings").hasAttribute("aria-expanded")).toBe(false);
});

it("runs an item's press, and not a disabled one's", async () => {
  const pressed: string[] = [];
  await render(
    h(
      IconRail,
      { "aria-label": "Views" },
      h(IconRailItem, { label: "Settings", icon, onPress: () => pressed.push("settings") }),
      h(IconRailItem, {
        label: "Help",
        icon,
        isDisabled: true,
        onPress: () => pressed.push("help"),
      }),
    ),
  );
  await act(async () => button("Settings").click());
  await act(async () => button("Help").click());
  expect(pressed).toEqual(["settings"]);
});

it("keeps its children's order, a spacer and a separator between them where they are put", async () => {
  await render(
    h(
      IconRail,
      { "aria-label": "Views", orientation: "horizontal" },
      h(IconRailItem, { label: "Library", icon }),
      h(IconRailSeparator),
      h(IconRailItem, { label: "Profiler", icon }),
      h(IconRailSpacer),
      h(IconRailItem, { label: "Settings", icon }),
    ),
  );
  const rail = container.querySelector('[role="toolbar"]')!;
  expect(rail.getAttribute("aria-orientation")).toBe("horizontal");
  const kinds = [...rail.children].map(
    (child) => child.getAttribute("aria-label") ?? child.getAttribute("role") ?? "spacer",
  );
  expect(kinds).toEqual(["Library", "separator", "Profiler", "spacer", "Settings"]);
});
