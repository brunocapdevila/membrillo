/** Review of #1003: proofs of the findings. */
import { createRegistry, type TestRegistry } from "../../tests/workbench/registry.ts";
import { Button } from "../../src/index.ts";
import { type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { CommandsProvider } from "../../src/workbench/index.ts";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const each of cleanups.splice(0)) each();
});

function mount(controls: ReactNode) {
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const ran = { space: 0, left: 0 };
  registry.register({
    id: "play",
    title: "Play",
    keybinding: "Space",
    run: () => void ran.space++,
  });
  registry.register({
    id: "back",
    title: "Back",
    keybinding: "ArrowLeft",
    run: () => void ran.left++,
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<CommandsProvider registry={registry}>{controls}</CommandsProvider>));
  cleanups.push(() => {
    root.unmount();
    host.remove();
  });
  return ran;
}

it("a focused separator handling ArrowLeft itself hears it", async () => {
  let resized = 0;
  const ran = mount(
    <div
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      data-testid="sep"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          resized++;
          event.preventDefault();
        }
      }}
    />,
  );
  const separator = document.querySelector<HTMLElement>("[data-testid=sep]")!;
  separator.focus();
  await userEvent.keyboard("{ArrowLeft}");
  expect({ resized, commandRan: ran.left }).toEqual({ resized: 1, commandRan: 0 });
});

it("a focused group handling Space itself hears it", async () => {
  let handled = 0;
  const ran = mount(
    <div
      role="group"
      tabIndex={0}
      data-testid="group"
      onKeyDown={(event) => {
        if (event.key === " ") {
          handled++;
          event.preventDefault();
        }
      }}
    />,
  );
  document.querySelector<HTMLElement>("[data-testid=group]")!.focus();
  await userEvent.keyboard(" ");
  expect({ handled, commandRan: ran.space }).toEqual({ handled: 1, commandRan: 0 });
});

it("a lost Space keyup does not swallow the release of a later walked press", async () => {
  // The keyup of the first press never arrives (the window lost focus while Space was held).
  let lost = false;
  const loseFirstKeyup = (event: KeyboardEvent) => {
    if (!lost && event.code === "Space") {
      lost = true;
      event.stopImmediatePropagation();
    }
  };
  window.addEventListener("keyup", loseFirstKeyup, true);
  cleanups.push(() => window.removeEventListener("keyup", loseFirstKeyup, true));
  let pressed = 0;
  const ran = mount(
    <>
      <Button onPress={() => pressed++}>Loop</Button>
      <Button onPress={() => {}}>Other</Button>
    </>,
  );
  const [loop, other] = document.querySelectorAll<HTMLElement>("button");
  await userEvent.click(other!);
  await userEvent.keyboard(" ");
  expect(ran.space).toBe(1);
  expect(lost).toBe(true);
  // The keyboard walks onto Loop, and Space presses it.
  await userEvent.keyboard("{Tab}");
  loop!.focus();
  await userEvent.keyboard(" ");
  expect(ran.space).toBe(1);
  expect(pressed).toBe(1);
});

it("ArrowLeft from the numpad (code Numpad4) on a focused slider is the slider's", async () => {
  const ran = mount(
    <div
      role="slider"
      tabIndex={0}
      aria-valuenow={5}
      aria-valuemin={0}
      aria-valuemax={10}
      data-testid="slider"
    />,
  );
  const slider = document.querySelector<HTMLElement>("[data-testid=slider]")!;
  slider.focus();
  // Control check: the main arrow is the slider's.
  await userEvent.keyboard("{ArrowLeft}");
  expect(ran.left).toBe(0);
  slider.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "ArrowLeft",
      code: "Numpad4",
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(ran.left).toBe(0);
});
