import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { ExplorerEdge } from "../../src/workbench/explorer-edge.tsx";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

function mount() {
  const host = document.createElement("div");
  host.style.cssText = "display:flex;width:600px;height:100px";
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <>
        <div id="panel" style={{ flex: "0 0 40%" }} />
        <ExplorerEdge
          label="Side"
          width={undefined}
          onResize={() => {}}
          limits={() => [100, 500]}
        />
        <div style={{ flex: 1 }} />
      </>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return { host, separator: host.querySelector("[role=separator]")! };
}

it("the separator's value follows the panel's drawn width", async () => {
  const { host, separator } = mount();
  const panel = host.querySelector("#panel")!;
  expect(separator.getAttribute("aria-valuenow")).toBe(
    String(Math.round(panel.getBoundingClientRect().width)),
  );
  host.style.width = "300px";
  await new Promise((resolve) => setTimeout(resolve, 200));
  const now = Math.round(panel.getBoundingClientRect().width);
  expect(now).toBe(120);
  expect(separator.getAttribute("aria-valuenow")).toBe(String(now));
});

it("the separator says the range its pixel value is in", () => {
  const { separator } = mount();
  expect(separator.getAttribute("aria-valuemin")).not.toBeNull();
  expect(separator.getAttribute("aria-valuemax")).not.toBeNull();
});

import { cdp, server, userEvent } from "vite-plus/test/browser";
import { Group, Input } from "react-aria-components";
import { listBoxItem } from "@membrillo/design/styles/collection";
import { groupedInput, input as inputBox, inputGroup } from "@membrillo/design/styles/field";
import { treeItem } from "@membrillo/design/styles/tree";

// Forced colours are emulated through Chromium's DevTools protocol, which only Chromium has.
it.skipIf(server.browser !== "chromium")(
  "under forced colours, a field focused by a click shows one ring: a field alone, a field in a group",
  async () => {
    await cdp().send("Emulation.setEmulatedMedia", {
      features: [{ name: "forced-colors", value: "active" }],
    });
    try {
      expect(matchMedia("(forced-colors: active)").matches).toBe(true);
      const host = document.createElement("div");
      document.body.append(host);
      const root = createRoot(host);
      flushSync(() =>
        root.render(
          <>
            <Group aria-label="field" className={inputGroup}>
              <Input aria-label="value" className={groupedInput} />
            </Group>
            <Input aria-label="alone" className={inputBox} />
          </>,
        ),
      );
      cleanup = () => {
        root.unmount();
        host.remove();
      };
      const input = host.querySelector("input")!;
      const group = host.querySelector("[role=group]")!;
      await userEvent.click(input);
      expect(document.activeElement).toBe(input);
      expect(group.hasAttribute("data-focus-within")).toBe(true);
      const ring = (el: Element) => {
        const s = getComputedStyle(el);
        return `${s.outlineStyle} ${s.outlineWidth}`;
      };
      const rings = [ring(group), ring(input)].filter((r) => !r.startsWith("none"));
      expect({ group: ring(group), input: ring(input), count: rings.length }).toMatchObject({
        group: "solid 2px",
        count: 1,
      });
      const alone = host.querySelector<HTMLInputElement>("[aria-label=alone]")!;
      await userEvent.click(alone);
      expect(ring(alone)).toBe("solid 2px");
    } finally {
      await cdp().send("Emulation.setEmulatedMedia", { features: [] });
    }
  },
);

it.skipIf(server.browser !== "chromium")(
  "under forced colours, a selected row and tree item show in the system's Highlight",
  async () => {
    await cdp().send("Emulation.setEmulatedMedia", {
      features: [{ name: "forced-colors", value: "active" }],
    });
    try {
      const host = document.createElement("div");
      document.body.append(host);
      host.innerHTML = `
        <div class="${listBoxItem}" role="option" data-selected>a row</div>
        <div class="${treeItem}" role="treeitem" data-selected>a tree item</div>
        <div id="probe" style="forced-color-adjust: none; background: Highlight"></div>`;
      cleanup = () => host.remove();
      const highlight = getComputedStyle(host.querySelector("#probe")!).backgroundColor;
      for (const selected of host.querySelectorAll("[data-selected]"))
        expect(getComputedStyle(selected).backgroundColor).toBe(highlight);
    } finally {
      await cdp().send("Emulation.setEmulatedMedia", { features: [] });
    }
  },
);
