import {
  Button,
  Menu,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Popover,
  Submenu,
} from "@membrillo/ui";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  shortcutOf,
  useAvailable,
  useCommandRegistry,
  useCommandById,
  useCommands,
  useRunCommand,
} from "./keyboard.tsx";
import * as css from "./workbench.css.ts";

/**
 * A menu entry: a command by id, a separator, a submenu, or `commands`: a
 * prefix of ids, standing for every command registered under it (as
 * registered, kept current), so a menu lists what a part of the app
 * registers without naming each (a dock's "Show …" for each of its panels).
 */
export type MenuEntry =
  | { command: string }
  | { commands: string }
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
    if ("commands" in entry) return <CommandItems key={entry.commands} prefix={entry.commands} />;
    return <CommandItem key={entry.command} id={entry.command} />;
  });
}

/** Every command whose id begins with `prefix`, an item each, in the registry's order. */
function CommandItems({ prefix }: { prefix: string }) {
  const commands = useCommands();
  return commands
    .filter((command) => command.id.startsWith(prefix))
    .map((command) => <CommandItem key={command.id} id={command.id} />);
}

/**
 * A command as a menu item: its title alone, its shortcut, disabled while it cannot run. Its
 * description is the command palette's: under every item of a menu it made the rows two lines
 * tall and the menu wide, easy to leave or to slip a row in.
 */
function CommandItem({ id }: { id: string }) {
  const registry = useCommandRegistry();
  const command = useCommandById(id);
  const available = useAvailable(id);
  if (!command) return null;
  return (
    <MenuItem id={id} shortcut={shortcutOf(registry, command)} isDisabled={!available}>
      {command.title}
    </MenuItem>
  );
}

/**
 * A menu of commands drawn as a menu bar's menu draws them (`MenuEntry`):
 * for a context menu (@membrillo/ui's `ContextMenu`), so that it runs the
 * same commands as the app's menus, with their shortcuts, each disabled
 * while it cannot run.
 */
export function CommandMenu({ items, label }: { items: MenuEntry[]; label: string }) {
  const run = useRunCommand();
  return (
    <Menu aria-label={label} autoFocus="first" onAction={(id) => run(String(id))}>
      {entries(items)}
    </Menu>
  );
}

export interface MenuBarProps {
  menus: MenuSpec[];
  /** Centred in the bar: a few controls always at hand (a transport), so no row below is needed. */
  center?: ReactNode;
  /** At the bar's end: what is open (a document's name), quiet. */
  end?: ReactNode;
}

/**
 * A desktop menu bar: open one menu and the others open as the pointer moves
 * over them; left and right arrows walk between menus. A `center` and an
 * `end` share the bar, so an app needs no toolbar row for them; the centre
 * sits in the middle of what the menus and the end leave, and where it does
 * not fit (a wide one, a narrow page) it takes the next line under the menus.
 */
export function MenuBar({ menus, center, end }: MenuBarProps) {
  const run = useRunCommand();
  const [open, setOpen] = useState<number | null>(null);
  /** The menus' own part of the bar: a click on the centre or the end is a click elsewhere. */
  const bar = useRef<HTMLDivElement>(null);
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
    <nav className={css.menubar} aria-label="Menu bar">
      <div ref={bar} className={css.menubarStart}>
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
                <Menu data-menubar-menu autoFocus="first" onAction={(id) => run(String(id))}>
                  {entries(menu.items, menu.label)}
                </Menu>
              </div>
            </Popover>
          </MenuTrigger>
        ))}
      </div>
      {center && <div className={css.menubarCenter}>{center}</div>}
      <div className={css.menubarEnd}>{end}</div>
    </nav>
  );
}
