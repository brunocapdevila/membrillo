// @vitest-environment happy-dom
/**
 * `CommandsProvider` and its hooks over a `milundo-commands` registry: keys,
 * `typing`, commands registered from views, runs and their failures.
 */
import { type TestRegistry, createRegistry } from "./registry.ts";
import { type Command, typingKey } from "../../src/workbench/commands.ts";
import { act, createElement as h, type ReactNode, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vite-plus/test";
import {
  CommandsProvider,
  isTextField,
  useCommand,
  useCommandList,
  useRunCommand,
} from "../../src/workbench/keyboard.tsx";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

const mounted: { root: Root; container: HTMLElement }[] = [];

afterEach(async () => {
  for (const { root, container } of mounted.splice(0)) {
    await act(async () => root.unmount());
    container.remove();
  }
});

/** `children` under a provider of `registry`, in StrictMode. */
async function render(registry: TestRegistry, children: ReactNode, onError = vi.fn()) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mounted.push({ root, container });
  const draw = (next: ReactNode) =>
    act(async () =>
      root.render(h(StrictMode, null, h(CommandsProvider, { registry, onError, children: next }))),
    );
  await draw(children);
  return { container, onError, rerender: draw };
}

const press = (key: string, held: Partial<Record<"metaKey" | "ctrlKey", boolean>> = {}) =>
  act(async () => {
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...held }),
    );
  });

const settle = () => act(async () => new Promise((done) => setTimeout(done, 5)));

/** A component registering `command` while mounted. */
const Registers = ({ command }: { command: Command }) => {
  useCommand(command);
  return null;
};

describe("CommandsProvider", () => {
  it("reads `typing` from the focused element before each press, a removed field too", async () => {
    const registry = createRegistry({ platform: "mac" });
    const deleted = vi.fn();
    registry.register({ id: "delete", title: "Delete", keybinding: "Backspace", run: deleted });
    await render(registry, null);
    // A field outside React (a popover's), so it can be taken out under it.
    const input = document.createElement("input");
    document.body.append(input);
    await act(async () => input.focus());
    expect(registry.context.get(typingKey)).toBe(true);
    await press("Backspace");
    expect(deleted).not.toHaveBeenCalled();
    // Removed while focused: no focusout says so, the press reads it again.
    await act(async () => input.remove());
    await press("Backspace");
    expect(deleted).toHaveBeenCalledOnce();
  });

  it("leaves a select its plain keys, while every chord still runs, ⌘Z too", async () => {
    const registry = createRegistry({ platform: "mac" });
    const deleted = vi.fn();
    const saved = vi.fn();
    const undone = vi.fn();
    registry.register({ id: "delete", title: "Delete", keybinding: "Backspace", run: deleted });
    registry.register({ id: "save", title: "Save", keybinding: "Mod+S", run: saved });
    registry.register({ id: "edit.undo", title: "Undo", keybinding: "Mod+Z", run: undone });
    const { container } = await render(
      registry,
      h("select", { "aria-label": "pick" }, h("option", null, "a")),
    );
    await act(async () => container.querySelector("select")!.focus());
    await press("Backspace");
    await press("s", { metaKey: true });
    await press("z", { metaKey: true });
    expect(deleted).not.toHaveBeenCalled();
    expect(saved).toHaveBeenCalledOnce();
    expect(undone).toHaveBeenCalledOnce();
    // A select is not a text field: `typing` stays false, so no chord is held back.
    expect(registry.context.get(typingKey)).toBe(false);
    expect(isTextField(document.createElement("select"))).toBe(false);
    const box = document.createElement("input");
    box.type = "checkbox";
    expect(isTextField(box)).toBe(false);
  });

  it("tells `onError` of a key's command that fails, once", async () => {
    const registry = createRegistry({ platform: "mac" });
    registry.register({
      id: "fails",
      title: "Fails",
      keybinding: "F2",
      run: () => {
        throw new Error("boom");
      },
    });
    const { onError } = await render(registry, null);
    await press("F2");
    await settle();
    expect(onError).toHaveBeenCalledOnce();
    expect(onError.mock.calls[0]![0]).toMatchObject({ cause: new Error("boom") });
  });

  it("lets a view's command replace one of its id, the one before answering after", async () => {
    const registry = createRegistry({ platform: "mac" });
    const first = { id: "go", title: "First", run: vi.fn() };
    const second = { id: "go", title: "Second", run: vi.fn() };
    const { onError, rerender } = await render(registry, [
      h(Registers, { key: "a", command: first }),
      h(Registers, { key: "b", command: second }),
    ]);
    expect(registry.get("go")).toBe(second);
    await rerender([h(Registers, { key: "a", command: first })]);
    expect(registry.get("go")).toBe(first);
    expect(onError).not.toHaveBeenCalled();
  });

  it("registers a list, telling `onError` of one that does not parse and keeping the others", async () => {
    const registry = createRegistry({ platform: "mac" });
    const List = ({ list }: { list: Command[] }) => {
      useCommandList(list);
      return null;
    };
    const list = [
      { id: "a", title: "A", run: vi.fn() },
      { id: "b", title: "B", keybinding: "Ctrl+B", run: vi.fn() },
      { id: "c", title: "C", run: vi.fn() },
    ];
    const { onError } = await render(registry, h(List, { list }));
    expect(registry.list().map((command) => command.id)).toEqual(["a", "c"]);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ name: "KeybindingError" }));
  });

  it("runs from a view: quietly nothing when unavailable, a failure to `onError`", async () => {
    const registry = createRegistry({ platform: "mac" });
    let open = false;
    const quiet = vi.fn();
    registry.register({ id: "quiet", title: "Quiet", enabled: () => open, run: quiet });
    registry.register({ id: "fails", title: "Fails", run: () => Promise.reject(new Error("no")) });
    let run: ((id: string) => void) | undefined;
    const Runs = () => {
      run = useRunCommand();
      return null;
    };
    const { onError } = await render(registry, h(Runs));
    await act(async () => run!("quiet"));
    expect(quiet).not.toHaveBeenCalled();
    open = true;
    await act(async () => run!("quiet"));
    expect(quiet).toHaveBeenCalledOnce();
    await act(async () => run!("fails"));
    await settle();
    expect(onError.mock.calls).toEqual([[new Error("no")]]);
  });
});
