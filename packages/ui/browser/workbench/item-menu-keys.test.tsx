/** The keyboard's own `contextmenu` (Menu key, Shift+F10) in a text being edited is the browser's. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { ActionMenu, ItemMenu, menuHost } from "../../src/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

it.each(["Tab", "a first click"])(
  "leaves it to the browser in a field focused by %s",
  async (by) => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    cleanup = () => {
      root.unmount();
      host.remove();
    };
    flushSync(() =>
      root.render(
        <>
          <button type="button">before</button>
          <div {...menuHost} style={{ position: "relative", width: 300 }}>
            <input aria-label="Clarity" defaultValue="1" />
            <ItemMenu
              label="Actions for Clarity"
              menu={() => (
                <ActionMenu
                  label="Actions"
                  groups={[[{ id: "reset", label: "Reset", run() {} }]]}
                />
              )}
            />
          </div>
        </>,
      ),
    );
    const input = host.querySelector("input")!;
    if (by === "Tab") {
      host.querySelector("button")!.focus();
      await userEvent.keyboard("{Tab}");
    } else await userEvent.click(input);
    expect(document.activeElement).toBe(input);

    // Stands in for the event the key makes on Windows and Linux: no pointer goes down before it.
    const box = input.getBoundingClientRect();
    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: box.left + 5,
      clientY: box.top + 5,
    });
    input.dispatchEvent(event);
    await new Promise((resolve) => setTimeout(resolve, 200));
    const isOpen = document.querySelector('[role="menuitem"]') !== null;
    expect({ prevented: event.defaultPrevented, isOpen }).toEqual({
      prevented: false,
      isOpen: false,
    });
  },
);
