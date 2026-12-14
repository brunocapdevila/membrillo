/**
 * Who has a key, in a real browser where focus and presses are its own: every kind of control
 * clicked, then Space, which the app binds (play, say). Clicked, Space is the app's and the
 * control is not pressed again; walked onto by the keyboard, the control keeps it.
 */
import { createRegistry, type TestRegistry } from "../../tests/workbench/registry.ts";
import {
  Button,
  Checkbox,
  Menu,
  MenuItem,
  MenuTrigger,
  Option,
  Popover,
  Select,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TextField,
  Toggle,
} from "../../src/index.ts";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { CommandsProvider, createKeyRouter, useKeyClaim } from "../../src/workbench/index.ts";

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

/** The app: Space bound to play, and the controls under its provider. */
function mount(controls: ReactNode) {
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const played = { count: 0, nudged: 0 };
  registry.register({
    id: "nudge",
    title: "Nudge",
    keybinding: "ArrowDown",
    run: () => void played.nudged++,
  });
  registry.register({
    id: "play",
    title: "Play",
    keybinding: "Space",
    run: () => void played.count++,
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<CommandsProvider registry={registry}>{controls}</CommandsProvider>));
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return played;
}

const counts = { pressed: 0, toggled: 0, checked: 0, switched: 0, tab: "a", picked: "one" };
function Controls() {
  const [tab, setTab] = useState<string>("a");
  const [picked, setPicked] = useState<string>("one");
  counts.tab = tab;
  counts.picked = picked;
  return (
    <>
      <Button onPress={() => counts.pressed++}>Loop</Button>
      <Toggle onChange={() => counts.toggled++}>Metronome</Toggle>
      <Checkbox onChange={() => counts.checked++}>Snap</Checkbox>
      <Switch onChange={() => counts.switched++}>Follow</Switch>
      <Select
        label="Shape"
        selectedKey={picked}
        onSelectionChange={(key) => setPicked(String(key))}
      >
        <Option id="one">One</Option>
        <Option id="two">Two</Option>
      </Select>
      <select aria-label="Native" defaultValue="x">
        <option value="x">x</option>
        <option value="y">y</option>
      </select>
      <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key))}>
        <TabList aria-label="Views">
          <Tab id="a">A</Tab>
          <Tab id="b">B</Tab>
        </TabList>
        <TabPanel id="a">a</TabPanel>
        <TabPanel id="b">b</TabPanel>
      </Tabs>
      <TextField label="Tempo" />
    </>
  );
}
/**
 * The keyboard walking onto a control: a Tab pressed, then focus arriving. Safari's Tab skips
 * buttons unless the person turns that on, so focus is put there by hand after the press.
 */
const walkTo = async (element: HTMLElement) => {
  await userEvent.keyboard("{Tab}");
  element.focus();
};

const reset = () => Object.assign(counts, { pressed: 0, toggled: 0, checked: 0, switched: 0 });

it("a button clicked: Space plays, and the button is not pressed again", async () => {
  const played = mount(<Controls />);
  reset();
  await userEvent.click(document.querySelector("button")!);
  expect(counts.pressed).toBe(1);
  await userEvent.keyboard(" ");
  expect(played.count).toBe(1);
  expect(counts.pressed).toBe(1);
});

it("a toggle, a checkbox and a switch clicked: Space plays, none of them changes again", async () => {
  const played = mount(<Controls />);
  reset();
  for (const name of ["Metronome", "Snap", "Follow"]) {
    const control = [...document.querySelectorAll<HTMLElement>("button, label")].find(
      (each) => each.textContent?.trim() === name,
    )!;
    await userEvent.click(control);
  }
  expect([counts.toggled, counts.checked, counts.switched]).toEqual([1, 1, 1]);
  await userEvent.keyboard(" ");
  expect(played.count).toBe(1);
  expect([counts.toggled, counts.checked, counts.switched]).toEqual([1, 1, 1]);
});

it("a select picked from with the mouse: Space plays, its list does not open again", async () => {
  const played = mount(<Controls />);
  const trigger = document.querySelector<HTMLElement>("[aria-haspopup=listbox]")!;
  await userEvent.click(trigger);
  await userEvent.click(document.querySelector<HTMLElement>("[role=option][data-key=two]")!);
  // React Aria gives focus back to the trigger as its list closes: it only landed there.
  await until(
    () => !document.querySelector("[role=listbox]") && document.activeElement === trigger,
    "the list to close and focus to come back to its trigger",
  );
  expect(counts.picked).toBe("two");
  await userEvent.keyboard(" ");
  await frames();
  expect(played.count).toBe(1);
  expect(document.querySelector("[role=listbox]")).toBeNull();
});

it("a native select clicked: Space plays; its arrows stay its own", async () => {
  const played = mount(<Controls />);
  const native = document.querySelector<HTMLSelectElement>("select[aria-label=Native]")!;
  native.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  native.focus();
  await userEvent.keyboard(" ");
  expect(played.count).toBe(1);
  // What the arrow does is the browser's (it opens the list on a Mac): never the app's nudge.
  await userEvent.keyboard("{ArrowDown}");
  expect(played.nudged).toBe(0);
  await userEvent.keyboard("{Escape}");
});

it("a tab clicked: Space plays, the arrows still move between tabs", async () => {
  const played = mount(<Controls />);
  await userEvent.click(document.querySelector<HTMLElement>("[role=tab][data-key=b]")!);
  expect(counts.tab).toBe("b");
  await userEvent.keyboard(" ");
  expect(played.count).toBe(1);
  await userEvent.keyboard("{ArrowLeft}");
  expect(counts.tab).toBe("a");
});

it("walked onto by the keyboard, a control keeps Space and the app does not play", async () => {
  const played = mount(<Controls />);
  reset();
  const [loop, metronome] = document.querySelectorAll<HTMLElement>("button");
  await walkTo(loop!);
  await userEvent.keyboard(" ");
  expect(counts.pressed).toBe(1);
  await walkTo(metronome!);
  await userEvent.keyboard(" ");
  expect(counts.toggled).toBe(1);
  expect(played.count).toBe(0);
});

it("typing in a field, Space is a character; a click elsewhere, then Space plays", async () => {
  const played = mount(<Controls />);
  const input = document.querySelector<HTMLInputElement>("input[type=text], input:not([type])")!;
  await userEvent.click(input);
  await userEvent.keyboard("1 2");
  expect(input.value).toBe("1 2");
  expect(played.count).toBe(0);
  await userEvent.click(document.body);
  await userEvent.keyboard(" ");
  expect(played.count).toBe(1);
});

it("a clicked control draws no keyboard ring at the next key: it is marked as only landed", async () => {
  mount(<Controls />);
  const button = document.querySelector("button")!;
  await userEvent.click(button);
  expect(button.hasAttribute("data-landed-focus")).toBe(true);
  await walkTo(button);
  expect(button.hasAttribute("data-landed-focus")).toBe(false);
});

it("Space held after a click: the repeats and the release are the app's, the button is not pressed", async () => {
  const played = mount(<Controls />);
  reset();
  const button = document.querySelector("button")!;
  await userEvent.click(button);
  expect(counts.pressed).toBe(1);
  const space = (type: "keydown" | "keyup", repeat = false) =>
    button.dispatchEvent(
      new KeyboardEvent(type, { key: " ", code: "Space", repeat, bubbles: true, cancelable: true }),
    );
  space("keydown");
  space("keydown", true);
  space("keydown", true);
  space("keyup");
  await frames();
  expect(played.count).toBe(1);
  expect(counts.pressed).toBe(1);
});

/** An app with no binding of its own for Space: a menu's trigger and its items. */
function mountMenu() {
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <CommandsProvider registry={registry}>
        <MenuTrigger>
          <Button aria-label="Mode">▾</Button>
          <Popover>
            <Menu aria-label="Mode" selectionMode="single" selectedKeys={["one"]}>
              <MenuItem id="one">One</MenuItem>
              <MenuItem id="two">Two</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
      </CommandsProvider>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return document.querySelector<HTMLElement>("[aria-label=Mode]")!;
}
const menuOpen = () => document.querySelector("[role=menu]") !== null;

it("a menu's item picked with the mouse, then Space: the menu does not open again, though the app binds no Space", async () => {
  const trigger = mountMenu();
  await userEvent.click(trigger);
  await until(menuOpen, "the menu to open");
  await userEvent.click(
    document.querySelector<HTMLElement>("[role=menuitemradio], [role=menuitem]")!,
  );
  await until(() => !menuOpen() && document.activeElement === trigger, "focus back on the trigger");
  await userEvent.keyboard(" ");
  await frames(4);
  expect(menuOpen()).toBe(false);
});

it("a menu closed from the keyboard gives focus back to its trigger: Space is the app's again, Enter opens it", async () => {
  const trigger = mountMenu();
  await walkTo(trigger);
  await userEvent.keyboard("{Enter}");
  await until(menuOpen, "the menu to open");
  await userEvent.keyboard("{Escape}");
  await until(() => !menuOpen() && document.activeElement === trigger, "focus back on the trigger");
  // Focus a popup gives back is not the keyboard walking (melidrome's transport plays on Space).
  await userEvent.keyboard(" ");
  await frames(4);
  expect(menuOpen()).toBe(false);
  await userEvent.keyboard("{Enter}");
  await until(menuOpen, "Enter to open the menu again");
});

/** An app whose Space is a claim, with its press and its release (a tap plays, a hold pans). */
function mountClaim() {
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const heard: string[] = [];
  function Claims() {
    useKeyClaim({
      takes: (event) => event.code === "Space",
      down: (event) => heard.push(event.repeat ? "down repeat" : "down"),
      up: () => heard.push("up"),
    });
    return null;
  }
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <CommandsProvider registry={registry}>
        <Claims />
        <MenuTrigger>
          <Button aria-label="Mode">▾</Button>
          <Popover>
            <Menu aria-label="Mode" selectionMode="single" selectedKeys={["one"]}>
              <MenuItem id="one">One</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
        <Button>Walked</Button>
        <TextField label="Tempo" />
      </CommandsProvider>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return heard;
}

it("a claimed Space after a menu's item was picked: the claim has its press and release, the menu stays shut", async () => {
  const heard = mountClaim();
  const trigger = document.querySelector<HTMLElement>("[aria-label=Mode]")!;
  await userEvent.click(trigger);
  await until(menuOpen, "the menu to open");
  await userEvent.click(
    document.querySelector<HTMLElement>("[role=menuitemradio], [role=menuitem]")!,
  );
  await until(() => !menuOpen() && document.activeElement === trigger, "focus back on the trigger");
  await userEvent.keyboard(" ");
  await frames(4);
  expect(menuOpen()).toBe(false);
  expect(heard).toEqual(["down", "up"]);
});

it("a claimed Space: a control walked onto keeps it, a field typed in keeps it, the page's goes to the claim", async () => {
  const heard = mountClaim();
  const walked = [...document.querySelectorAll<HTMLElement>("button")].find(
    (each) => each.textContent === "Walked",
  )!;
  await walkTo(walked);
  await userEvent.keyboard(" ");
  expect(heard).toEqual([]);
  const input = document.querySelector<HTMLInputElement>("input")!;
  await userEvent.click(input);
  await userEvent.keyboard(" ");
  expect(input.value).toBe(" ");
  expect(heard).toEqual([]);
  await userEvent.click(document.body);
  await userEvent.keyboard(" ");
  expect(heard).toEqual(["down", "up"]);
});

it("one router for the page: a provider given the app's router runs its commands and claims through it, once", async () => {
  const keys = createKeyRouter();
  const detach = keys.attach(window);
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const heard: string[] = [];
  registry.register({
    id: "home",
    title: "Home",
    keybinding: "Home",
    run: () => void heard.push("command Home"),
  });
  // The app's own claim, made on its router before any provider (melidrome's computer keys).
  const removeEarly = keys.claim({
    takes: (event) => event.key === "a",
    down: () => heard.push("claim a"),
    rank: 0,
  });
  function Claims() {
    useKeyClaim({
      takes: (event) => event.code === "Space",
      down: () => heard.push("claim Space"),
      rank: 1,
    });
    return null;
  }
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <CommandsProvider registry={registry} keys={keys}>
        <Claims />
        <Button>Loop</Button>
      </CommandsProvider>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
    removeEarly();
    detach();
  };
  await userEvent.click(document.querySelector("button")!);
  await userEvent.keyboard(" a{Home}");
  expect(heard).toEqual(["claim Space", "claim a", "command Home"]);
});
