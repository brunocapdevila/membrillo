/** An item with a field in it: a right-click opens the item's menu, but in a text being edited. */
import { itemEnd } from "@membrillo/design/styles/item-menu";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { ActionMenu, ItemMenu, menuHost } from "../../src/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

const frames = async () => {
  for (let each = 0; each < 5; each++)
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
};

it("leaves a right-click to the browser only while the text is being edited", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const menu = () => (
    <ActionMenu label="Actions" groups={[[{ id: "reset", label: "Reset", run() {} }]]} />
  );
  flushSync(() =>
    root.render(
      <div {...menuHost} style={{ position: "relative", width: 300 }}>
        <input aria-label="Clarity" defaultValue="1" />
        <ItemMenu label="Actions for Clarity" menu={menu} />
      </div>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const input = host.querySelector("input")!;
  const isOpen = () => document.querySelector('[role="menuitem"]') !== null;
  await userEvent.click(input, { button: "right" });
  await frames();
  expect(isOpen()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(isOpen).toBe(false);

  await userEvent.click(input);
  let left: boolean | undefined;
  document.addEventListener("contextmenu", (event) => (left = !event.defaultPrevented), {
    once: true,
  });
  await userEvent.click(input, { button: "right" });
  await frames();
  expect(left).toBe(true);
  expect(isOpen()).toBe(false);
});

it("tells that it opens, by its dots and by a right-click, before its menu is asked for", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const order: string[] = [];
  const onOpen = vi.fn(() => void order.push("open"));
  const menu = () => {
    order.push("menu");
    return <ActionMenu label="Actions" groups={[[{ id: "reset", label: "Reset", run() {} }]]} />;
  };
  flushSync(() =>
    root.render(
      <div {...menuHost} style={{ position: "relative", width: 300, height: 30 }}>
        crate
        <span className={itemEnd} style={{ float: "right", height: 30 }}>
          <ItemMenu label="Actions for crate" menu={menu} onOpen={onOpen} />
        </span>
      </div>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const isOpen = () => document.querySelector('[role="menuitem"]') !== null;
  const item = host.querySelector<HTMLElement>("[data-menu-host]")!;
  await userEvent.click(item, { button: "right" });
  await expect.poll(isOpen).toBe(true);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(order[0]).toBe("open");
  await userEvent.keyboard("{Escape}");
  await expect.poll(isOpen).toBe(false);
  await userEvent.click(host.querySelector("button")!);
  await expect.poll(isOpen).toBe(true);
  expect(onOpen).toHaveBeenCalledTimes(2);
});
