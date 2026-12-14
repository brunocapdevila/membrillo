/** The command palette opened over a popover: it waits for focus to settle, never long. */
import { createRegistry } from "../../tests/workbench/registry.ts";
import { Popover } from "../../src/index.ts";
import { type ReactNode, useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { CommandPalette, CommandsProvider } from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

async function until(check: () => boolean, what: string, timeout = 3000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error(`timed out ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
function mount(children: ReactNode) {
  const registry = createRegistry({ platform: "mac" });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <CommandsProvider registry={registry}>
        <CommandPalette />
        {children}
      </CommandsProvider>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
}
const paletteOpen = () => document.querySelector("[aria-label='Command palette']") !== null;
/** Frames from now until the palette shows. */
const framesUntilPalette = () =>
  new Promise<{ count: number; atThree: Element | null }>((resolve) => {
    let count = 0;
    let atThree: Element | null = null;
    const tick = () => {
      count += 1;
      if (count === 3) atThree = document.activeElement;
      if (paletteOpen() || count > 60) resolve({ count, atThree });
      else requestAnimationFrame(tick);
    };
    const start = (event: KeyboardEvent) => {
      if (event.key !== "F1") return;
      document.removeEventListener("keydown", start, true);
      requestAnimationFrame(tick);
    };
    document.addEventListener("keydown", start, true);
  });

function Departing({ keep }: { keep: boolean }) {
  const anchor = useRef<HTMLSpanElement>(null);
  return (
    <>
      <span ref={anchor}>anchor</span>
      <Popover
        triggerRef={anchor}
        isOpen={keep ? true : undefined}
        defaultOpen={keep ? undefined : true}
        isNonModal
      >
        <button type="button" aria-label="inside">
          inside
        </button>
      </Popover>
    </>
  );
}

it("a departing popover giving focus back to nothing: the palette opens within a few frames", async () => {
  (document.activeElement as HTMLElement | null)?.blur();
  mount(<Departing keep={false} />);
  await until(() => document.querySelector("[aria-label=inside]") !== null, "the popover");
  document.querySelector<HTMLElement>("[aria-label=inside]")!.focus();
  expect(document.activeElement?.getAttribute("aria-label")).toBe("inside");
  const counted = framesUntilPalette();
  await userEvent.keyboard("{F1}");
  const { count, atThree } = await counted;
  expect(document.querySelector("[aria-label=inside]")).toBeNull();
  expect(atThree).toBe(document.body);
  expect(count).toBeLessThan(8);
});

it("a popover that never closes: the palette opens before its wait's cap", async () => {
  mount(<Departing keep />);
  await until(() => document.querySelector("[aria-label=inside]") !== null, "the popover");
  document.querySelector<HTMLElement>("[aria-label=inside]")!.focus();
  const counted = framesUntilPalette();
  await userEvent.keyboard("{F1}");
  const { count, atThree } = await counted;
  expect(document.querySelector("[aria-label=inside]")).not.toBeNull();
  expect(atThree?.getAttribute("aria-label")).toBe("inside");
  // A departing context menu may take four frames to go, so a staying one waits for eight.
  expect(count).toBeLessThan(11);
});

it("from a plain button, the palette opens within a few frames", async () => {
  mount(
    <button type="button" aria-label="plain">
      plain
    </button>,
  );
  document.querySelector<HTMLElement>("[aria-label=plain]")!.focus();
  const counted = framesUntilPalette();
  await userEvent.keyboard("{F1}");
  const { count } = await counted;
  expect(count).toBeLessThan(8);
});
