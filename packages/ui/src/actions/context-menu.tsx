import { useRef, useState, type ReactNode } from "react";
import { Button as AriaButton, MenuTrigger } from "react-aria-components";
import { Popover, restorePopoverFocus } from "../overlays/popover.tsx";

export interface ContextMenuProps {
  /** The element whose context menu this is. */
  children: ReactNode;
  /**
   * The menu: a Menu with its items, built when it opens, given the element
   * it opened on, so one context menu can serve a whole list. Give the Menu
   * `autoFocus="first"`, so the keyboard starts on its first item.
   */
  menu: (target: Element) => ReactNode;
  isDisabled?: boolean;
}

/**
 * A context menu: right-click, Shift+F10 or the Menu key opens `menu` at the
 * pointer, or under the focused element. React Aria has none, so it is its
 * MenuTrigger with an invisible anchor: Escape, focus and closing on action
 * work as in every other menu, and focus goes back where it was.
 */
export function ContextMenu({ children, menu, isDisabled = false }: ContextMenuProps) {
  const [at, setAt] = useState<{ x: number; y: number; target: Element } | null>(null);
  const previous = useRef<HTMLElement | null>(null);
  const open = (x: number, y: number, target: Element) => {
    previous.current = document.activeElement as HTMLElement | null;
    setAt({ x, y, target });
  };
  return (
    <div
      style={{ display: "contents" }}
      onContextMenu={(event) => {
        if (isDisabled) return;
        event.preventDefault();
        open(event.clientX, event.clientY, event.target as Element);
      }}
      onKeyDown={(event) => {
        if (isDisabled) return;
        if ((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu") {
          event.preventDefault();
          const target = event.target as Element;
          const box = target.getBoundingClientRect();
          open(box.left, box.bottom, target);
        }
      }}
    >
      {children}
      <MenuTrigger
        isOpen={at !== null}
        onOpenChange={(isOpen) => {
          if (isOpen) return;
          setAt(null);
          // The trigger is invisible: focus goes back to what had it.
          restorePopoverFocus(previous.current);
        }}
      >
        {/* Only the menu's anchor: hidden from assistive technology by its wrapper, which keeps
            the `aria-hidden` React Aria's Button drops (a nameless button found in every page). */}
        <span aria-hidden="true">
          <AriaButton
            excludeFromTabOrder
            style={{
              position: "fixed",
              left: at?.x ?? 0,
              top: at?.y ?? 0,
              width: 1,
              height: 1,
              padding: 0,
              border: 0,
              opacity: 0,
              pointerEvents: "none",
            }}
          />
        </span>
        <Popover placement="bottom start" offset={2}>
          {at && menu(at.target)}
        </Popover>
      </MenuTrigger>
    </div>
  );
}
