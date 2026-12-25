/** A right-click opens an item's menu at the pointer, wherever the item is drawn. */
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { ActionMenu, ItemMenu, menuHost } from "../../src/index.ts";
import { ResourceExplorerDialog } from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
beforeEach(() => page.viewport(1200, 800));
afterEach(() => cleanup?.());

const groups = [[{ id: "reset", label: "Reset", run() {} }]];
const show = (content: ReactNode) => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(content));
  cleanup = () => {
    root.unmount();
    host.remove();
  };
};
const settled = (element: Element) =>
  Promise.all(element.getAnimations().map((each) => each.finished));

/** How far the menu's corner is from the pointer of a real right-click on `target`. */
const missedBy = async (target: Element) => {
  let pointer = { x: Number.NaN, y: Number.NaN };
  document.addEventListener("contextmenu", ({ clientX: x, clientY: y }) => (pointer = { x, y }), {
    once: true,
    capture: true,
  });
  await userEvent.click(target, { button: "right", position: { x: 40, y: 8 } });
  const menu = () => document.querySelector('[role="menu"]');
  await expect.poll(menu).not.toBeNull();
  const popover = menu()!.closest("[data-placement]")!;
  await settled(popover);
  const box = popover.getBoundingClientRect();
  return { x: Math.round(box.left - pointer.x), y: Math.round(box.top - pointer.y) };
};
const expectNear = (missed: { x: number; y: number }) => {
  const far = Math.max(Math.abs(missed.x), Math.abs(missed.y));
  expect(far, `menu minus pointer: ${JSON.stringify(missed)}`).toBeLessThanOrEqual(8);
};

it.each([
  ["plain", {}],
  ["transform", { transform: "translate(0px, 0px)" }],
  ["backdrop-filter", { backdropFilter: "blur(4px)" }],
])("opens at the pointer in a box with: %s", async (_, style) => {
  show(
    <div style={{ position: "absolute", left: 200, top: 150, width: 300, ...style }}>
      <div {...menuHost} data-testid="item" style={{ position: "relative", height: 30 }}>
        crate
        <ItemMenu
          label="Actions for crate"
          menu={() => <ActionMenu label="Actions" groups={groups} />}
        />
      </div>
    </div>,
  );
  expectNear(await missedBy(document.querySelector('[data-testid="item"]')!));
});

it.each([
  ["where it opens", undefined],
  ["dragged", "60px 40px"],
])("opens at the pointer in the explorer's dialog, %s", async (_, translate) => {
  show(
    <ResourceExplorerDialog
      isOpen
      onClose={() => {}}
      resources={[{ key: "a", name: "Siren", location: "assets", folder: "", kind: "Patch" }]}
      locations={[{ id: "assets", label: "Assets" }]}
      shelf={{ favorites: [], recent: [] }}
      onToggleFavorite={() => {}}
      onOpen={() => {}}
      menuOf={() => groups}
    />,
  );
  await expect.poll(() => document.querySelector('[data-key="a"]')).not.toBeNull();
  const modal = document.querySelector<HTMLElement>('[role="dialog"]')!.parentElement!;
  await settled(modal);
  // As a drag of its bar leaves it (`dialog-drag.ts`).
  if (translate) modal.style.translate = translate;
  expectNear(await missedBy(document.querySelector('[data-key="a"]')!));
});
