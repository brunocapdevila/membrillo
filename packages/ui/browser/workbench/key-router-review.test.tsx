/** Review of #1004: proofs for its findings. */
import { createRegistry, type TestRegistry } from "../../tests/workbench/registry.ts";
import { Button, Menu, MenuItem, MenuTrigger, Option, Popover, Select } from "../../src/index.ts";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  CommandsProvider,
  createKeyRouter,
  type KeyClaim,
  useKeyClaim,
} from "../../src/workbench/index.ts";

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
const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const next = (left: number) => (left ? requestAnimationFrame(() => next(left - 1)) : resolve());
    next(count);
  });
const walkTo = async (element: HTMLElement) => {
  await userEvent.keyboard("{Tab}");
  element.focus();
};

function mount(children: ReactNode) {
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const played = { count: 0 };
  registry.register({
    id: "play",
    title: "Play",
    keybinding: "Space",
    run: () => void played.count++,
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<CommandsProvider registry={registry}>{children}</CommandsProvider>));
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return { played, root, registry };
}
const menuOpen = () => document.querySelector("[role=menu]") !== null;

it("a menu opened and closed from the keyboard alone: its trigger is not marked landed", async () => {
  mount(
    <MenuTrigger>
      <Button aria-label="Mode">▾</Button>
      <Popover>
        <Menu aria-label="Mode">
          <MenuItem id="one">One</MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>,
  );
  const trigger = document.querySelector<HTMLElement>("[aria-label=Mode]")!;
  await walkTo(trigger);
  await userEvent.keyboard("{Enter}");
  await until(menuOpen, "the menu to open");
  await userEvent.keyboard("{Escape}");
  await until(() => !menuOpen() && document.activeElement === trigger, "focus back on the trigger");
  expect(trigger.hasAttribute("data-landed-focus")).toBe(false);
});

it("a button walked onto and pressed, the window leaving and coming back: Space still presses it", async () => {
  const pressed = { count: 0 };
  const { played } = mount(<Button onPress={() => pressed.count++}>Loop</Button>);
  const button = document.querySelector<HTMLElement>("button")!;
  await walkTo(button);
  await userEvent.keyboard(" ");
  expect(pressed.count).toBe(1);
  // The window loses focus and gets it back, as a browser tells it.
  window.dispatchEvent(new FocusEvent("blur"));
  button.dispatchEvent(new FocusEvent("blur"));
  button.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  window.dispatchEvent(new FocusEvent("focus"));
  button.dispatchEvent(new FocusEvent("focus"));
  button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  expect(document.activeElement).toBe(button);
  await userEvent.keyboard(" ");
  await frames(2);
  expect(played.count).toBe(0);
  expect(pressed.count).toBe(2);
});

it("a select clicked, then a letter a claim takes: the select does not choose by it", async () => {
  const state = { picked: "one" };
  const heard: string[] = [];
  function App() {
    const [picked, setPicked] = useState("one");
    state.picked = picked;
    useKeyClaim({ takes: (event) => event.key === "t", down: () => heard.push("t") });
    return (
      <Select
        label="Shape"
        selectedKey={picked}
        onSelectionChange={(key) => setPicked(String(key))}
      >
        <Option id="one">One</Option>
        <Option id="two">Two</Option>
      </Select>
    );
  }
  mount(<App />);
  const trigger = document.querySelector<HTMLElement>("button")!;
  await userEvent.click(trigger);
  await until(() => document.querySelector("[role=listbox]") !== null, "the list to open");
  await userEvent.click(document.querySelector<HTMLElement>("[role=option]")!);
  await until(
    () => document.querySelector("[role=listbox]") === null && document.activeElement === trigger,
    "focus back on the trigger",
  );
  await userEvent.keyboard("t");
  await frames(4);
  expect(state.picked).toBe("one");
  expect(heard).toEqual(["t"]);
});

it("a claim's rank changed after mount is followed", async () => {
  const heard: string[] = [];
  function Claim({ name, rank }: { name: string; rank: number }) {
    useKeyClaim({ takes: (event) => event.key === "q", down: () => heard.push(name), rank });
    return null;
  }
  const { root, registry } = mount(
    <>
      <Claim name="first" rank={5} />
      <Claim name="second" rank={1} />
    </>,
  );
  await userEvent.keyboard("q");
  expect(heard).toEqual(["second"]);
  flushSync(() =>
    root.render(
      <CommandsProvider registry={registry}>
        <Claim name="first" rank={0} />
        <Claim name="second" rank={1} />
      </CommandsProvider>,
    ),
  );
  await frames(2);
  await userEvent.keyboard("q");
  expect(heard).toEqual(["second", "first"]);
});

it("a claim removed twice leaves the other claims", async () => {
  const router = createKeyRouter();
  const detach = router.attach(window);
  cleanup = detach;
  const heard: string[] = [];
  const make = (name: string): KeyClaim => ({
    takes: (event) => event.key === "w",
    down: () => heard.push(name),
  });
  router.claim(make("kept"));
  const remove = router.claim(make("gone"));
  remove();
  remove();
  await userEvent.keyboard("w");
  expect(heard).toEqual(["kept"]);
});
