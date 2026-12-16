// @vitest-environment happy-dom
/** `CommandRailItem`: a command as a rail's item, by the registry it is under. */
import "./style-scope.ts";
import { createRegistry } from "./registry.ts";
import { type Command } from "../../src/workbench/commands.ts";
import { act, createElement as h } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test";
import { IconRail } from "../../src/navigation/icon-rail.tsx";
import { CommandRailItem } from "../../src/workbench/command-rail-item.tsx";
import { CommandsProvider, useCommand } from "../../src/workbench/keyboard.tsx";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

let mounted: { root: Root; container: HTMLElement } | undefined;
afterEach(async () => {
  if (!mounted) return;
  await act(async () => mounted!.root.unmount());
  mounted.container.remove();
  mounted = undefined;
});

const Registers = ({ command }: { command: Command }) => {
  useCommand(command);
  return null;
};

async function rail(command?: Command) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () =>
    root.render(
      h(CommandsProvider, {
        registry: createRegistry({ platform: "mac" }),
        onError: vi.fn(),
        children: [
          command ? h(Registers, { key: "c", command }) : null,
          h(IconRail, {
            key: "r",
            "aria-label": "Side",
            children: h(CommandRailItem, { command: "settings", icon: h("svg", null) }),
          }),
        ],
      }),
    ),
  );
  return container.querySelector<HTMLButtonElement>('[data-command="settings"]');
}

it("draws a command by its title and runs it on a press", async () => {
  const run = vi.fn();
  const item = await rail({ id: "settings", title: "Settings…", run });
  expect(item?.getAttribute("aria-label")).toBe("Settings…");
  await act(async () => item!.click());
  expect(run).toHaveBeenCalledTimes(1);
});

it("is disabled while its command cannot run", async () => {
  const item = await rail({
    id: "settings",
    title: "Settings…",
    run: vi.fn(),
    enabled: () => false,
  });
  expect(item?.disabled).toBe(true);
});

it("draws nothing for a command the app does not have", async () => {
  expect(await rail()).toBeNull();
});
