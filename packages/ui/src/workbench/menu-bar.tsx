import { Button, Menu, MenuItem, MenuSeparator, MenuTrigger, Popover, Submenu } from "membrillo-ui";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { formatKeybinding } from "./commands.ts";
import { useCommandRegistry, useCommands } from "./keyboard.tsx";
import * as css from "./workbench.css.ts";

/** A menu entry: a command by id, a separator, or a submenu. */
export type MenuEntry =
  | { command: string }
  | { separator: true }
  | { label: string; items: MenuEntry[] };

export interface MenuSpec {
  label: string;
  items: MenuEntry[];
}

function entries(items: MenuEntry[], key = ""): ReactNode[] {
  return items.map((entry, i) => {
    if ("separator" in entry) return <MenuSeparator key={`${key}-${i}`} />;
    if ("items" in entry)
      return (
        <Submenu
          key={`${key}-${i}`}
          trigger={<MenuItem id={`${key}-${entry.label}`}>{entry.label}</MenuItem>}
        >
          {entries(entry.items, `${key}-${entry.label}`)}
        </Submenu>
      );
    return <CommandItem key={entry.command} id={entry.command} />;
  });
}

/** A command as a menu item: its title and description, its shortcut, disabled while it cannot run. */
function CommandItem({ id }: { id: string }) {
  const registry = useCommandRegistry();
  useCommands();
  const command = registry.get(id);
  if (!command) return null;
  return (
    <MenuItem
      id={id}
      shortcut={command.keybinding && formatKeybinding(command.keybinding, registry.platform)}
      description={command.description}
      isDisabled={command.enabled ? !command.enabled() : false}
    >
      {command.title}
    </MenuItem>
  );
}

/**
 * A desktop menu bar: open one menu and the others open as the pointer moves
 * over them; left and right arrows walk between menus.
 */
export function MenuBar({ menus }: { menus: MenuSpec[] }) {
  const registry = useCommandRegistry();
  const [open, setOpen] = useState<number | null>(null);
  const bar = useRef<HTMLElement>(null);
  // Non-modal menus don't close on a click elsewhere by themselves: this does. In the
  // capture phase, before a canvas (React Flow's) can stop the event.
  useEffect(() => {
    if (open === null) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (bar.current?.contains(target) || target?.closest?.("[role=menu], [data-trigger]")) return;
      setOpen(null);
    };
    globalThis.addEventListener("pointerdown", close, true);
    return () => globalThis.removeEventListener("pointerdown", close, true);
  }, [open]);
  const step = (event: KeyboardEvent, by: number) => {
    const inner = (event.target as HTMLElement).closest("[role=menu]");
    // Only from the top menu, and not from an item that opens a submenu.
    if (!inner?.hasAttribute("data-menubar-menu")) return;
    if (by > 0 && (event.target as HTMLElement).getAttribute("aria-haspopup")) return;
    event.preventDefault();
    setOpen((current) => (current === null ? null : (current + by + menus.length) % menus.length));
  };
  return (
    <nav ref={bar} className={css.menubar} aria-label="Menu bar">
      {menus.map((menu, i) => (
        <MenuTrigger
          key={menu.label}
          isOpen={open === i}
          onOpenChange={(isOpen) => setOpen(isOpen ? i : null)}
        >
          <Button
            intent="ghost"
            size="sm"
            onHoverStart={() => open !== null && open !== i && setOpen(i)}
          >
            {menu.label}
          </Button>
          {/* Non-modal: the other menu buttons stay reachable, so hovering switches menus. */}
          <Popover placement="bottom start" isNonModal>
            <div
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") step(event, 1);
                if (event.key === "ArrowLeft") step(event, -1);
              }}
            >
              <Menu data-menubar-menu autoFocus="first" onAction={(id) => registry.run(String(id))}>
                {entries(menu.items, menu.label)}
              </Menu>
            </div>
          </Popover>
        </MenuTrigger>
      ))}
    </nav>
  );
}
