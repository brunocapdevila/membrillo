import * as css from "@membrillo/design/styles/item-menu";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MenuTrigger } from "react-aria-components";
import { Icon } from "../icons/icon.tsx";
import { Popover } from "../overlays/popover.tsx";
import { Button } from "./button.tsx";
import { Menu, MenuItem, MenuSeparator } from "./menu.tsx";

/** One thing an item's menu does. */
export interface ItemAction {
  id: string;
  label: string;
  run: () => void;
  isDisabled?: boolean;
}

/** Actions that go together: groups are separated by a line. */
export type ItemActionGroup = readonly ItemAction[];

/** Put on the item an `ItemMenu` inside it is of: pointed at, its ⋯ shows; right-clicked, its menu opens. */
export const menuHost = { "data-menu-host": "" } as const;

const textField = 'input, textarea, [contenteditable]:not([contenteditable="false"])';
const hostOf = (element: Element | null) => element?.closest("[data-menu-host]") ?? null;

/** The menu of some groups of actions. */
export function ActionMenu({
  label,
  groups,
}: {
  label: string;
  groups: readonly ItemActionGroup[];
}) {
  const shown = groups.filter((group) => group.length > 0);
  const items = shown.flatMap((group, index) => [
    ...(index > 0 ? [<MenuSeparator key={`separator-${index}`} />] : []),
    ...group.map((action) => (
      <MenuItem key={action.id} id={action.id} isDisabled={action.isDisabled}>
        {action.label}
      </MenuItem>
    )),
  ]);
  return (
    <Menu
      aria-label={label}
      autoFocus="first"
      onAction={(key) =>
        shown
          .flat()
          .find(({ id }) => id === key)
          ?.run()
      }
    >
      {items}
    </Menu>
  );
}

/** Drawn only inside an open popover: the menu as it is when it opens. */
function Opened({ menu }: { menu: () => ReactNode }) {
  "use no memo";
  return menu();
}

/**
 * What an item offers, the same by its ⋯ and by a right-click (or Shift+F10, or the Menu key)
 * anywhere on it. The ⋯ is the sign that there is a menu: it shows as the item is pointed at, over
 * the end of the item, and takes no room of its own. Every item with a right-click menu has one, so
 * nothing is offered by a right-click that cannot be seen.
 *
 * It is written in the box at the item's end (design's `itemEnd`), before what stays there: the ⋯
 * stands against that box's start. The item is the nearest element round it with `menuHost`. In a
 * text being edited there, a right-click stays the browser's (copy, paste). With no host it is a
 * plain button, in sight where it is written.
 */
export function ItemMenu({
  label,
  menu,
  onOpen,
}: {
  /** What the ⋯ is called: `Actions for forest`. */
  label: string;
  /** The menu (an `ActionMenu`, or a `Menu` with `autoFocus="first"`), asked for as it opens. */
  menu: () => ReactNode;
  /** Told as it opens, either way: for a menu that acts on a selection, to select its item. */
  onOpen?: () => void;
}) {
  const slot = useRef<HTMLSpanElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  /** Where a right-click opened it: none when its button did. */
  const [at, setAt] = useState<{ x: number; y: number }>();
  /** Found before the first paint, so it never shows and then hides. */
  const [hosted, setHosted] = useState(false);
  useLayoutEffect(() => setHosted(hostOf(slot.current) !== null), []);
  const told = useRef(onOpen);
  useLayoutEffect(() => {
    told.current = onOpen;
  });
  useEffect(() => {
    const host = hostOf(slot.current);
    if (!host) return;
    /**
     * What had the focus as a right press went down, which moves it: its `contextmenu` comes after.
     * None for one made by a key, which leaves the focus where it is.
     */
    let pressed: { focused: Element | null } | undefined;
    const openAt = (event: Event, x: number, y: number) => {
      event.preventDefault();
      told.current?.();
      setAt({ x, y });
      setOpen(true);
    };
    const onPointerDown = (event: Event) => {
      const { button, ctrlKey } = event as PointerEvent;
      const opens = button === 2 || (button === 0 && ctrlKey);
      pressed = opens ? { focused: host.ownerDocument.activeElement } : undefined;
    };
    const onContextMenu = (event: Event) => {
      const { target, clientX, clientY } = event as MouseEvent;
      const editing = pressed ? pressed.focused : host.ownerDocument.activeElement;
      pressed = undefined;
      if (event.defaultPrevented || hostOf(target as Element) !== host) return;
      const field = (target as Element).closest(textField);
      if (field !== null && field === editing) return;
      openAt(event, clientX, clientY);
    };
    const onKeyDown = (event: Event) => {
      pressed = undefined;
      const { key, shiftKey, target } = event as KeyboardEvent;
      if (key !== "ContextMenu" && !(key === "F10" && shiftKey)) return;
      if (event.defaultPrevented || hostOf(target as Element) !== host) return;
      if ((target as Element).closest(textField)) return;
      const box = (target as Element).getBoundingClientRect();
      openAt(event, box.left, box.bottom);
    };
    host.addEventListener("pointerdown", onPointerDown, true);
    host.addEventListener("contextmenu", onContextMenu);
    host.addEventListener("keydown", onKeyDown);
    return () => {
      host.removeEventListener("pointerdown", onPointerDown, true);
      host.removeEventListener("contextmenu", onContextMenu);
      host.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  return (
    <span
      ref={slot}
      className={css.itemMenu}
      data-hosted={hosted ? "" : undefined}
      data-open={open || undefined}
    >
      {/* On the page itself: inside a dialog that was dragged, "fixed" is from the dialog's corner.
          Before the popover, which measures it as it opens. */}
      {at &&
        createPortal(
          <span
            ref={anchor}
            aria-hidden="true"
            className={css.itemMenuAnchor}
            style={{ left: at.x, top: at.y }}
          />,
          document.body,
        )}
      <MenuTrigger
        isOpen={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) return;
          told.current?.();
          // Opened by its button: under the button, wherever a right-click was before.
          setAt(undefined);
        }}
      >
        <Button size="xs" intent="ghost" iconOnly aria-label={label}>
          <Icon size={16} fill="currentColor" stroke="none">
            <circle cx="4.5" cy="12" r="1.875" />
            <circle cx="12" cy="12" r="1.875" />
            <circle cx="19.5" cy="12" r="1.875" />
          </Icon>
        </Button>
        <Popover
          placement={at ? "bottom start" : "bottom end"}
          {...(at && { triggerRef: anchor, offset: 2 })}
        >
          <Opened menu={menu} />
        </Popover>
      </MenuTrigger>
    </span>
  );
}
