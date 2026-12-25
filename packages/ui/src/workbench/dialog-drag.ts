import { type PointerEvent, useEffect, useRef } from "react";
import { keepVisible } from "./windows.ts";

/** What answers a press of its own: a drag never starts on one. A group only holds some. */
const pressed = 'button, input, select, textarea, a, [role]:not([role="group"]), [contenteditable]';

/**
 * A dialog moved by its bar. The props go on an element round the dialog's content, `dialogOf`
 * gives the element that moves from it, and `bar` is the selector of what it is dragged by: what
 * answers a press inside the bar keeps it. The bar's middle stays in the window, a smaller
 * window's too; the next time the dialog opens it is in the middle again.
 */
export function useDialogDrag(bar: string, dialogOf: (inside: HTMLElement) => HTMLElement | null) {
  const inside = useRef<HTMLDivElement>(null);
  const at = useRef({ x: 0, y: 0 });
  const drag = useRef<{ pointer: number; x: number; y: number } | null>(null);

  /** Moves it `x` and `y` from the middle, or as near as keeps its bar's middle in the window. */
  const place = (x: number, y: number) => {
    const dialog = inside.current && dialogOf(inside.current);
    if (!dialog) return;
    const now = dialog.getBoundingClientRect();
    const middle = { x: now.x - at.current.x, y: now.y - at.current.y };
    // Its ends hold buttons, which are no place to take it by: half of it stays.
    const kept = {
      x: Math.min(
        window.innerWidth - now.width / 2 - keepVisible,
        Math.max(keepVisible - now.width / 2, middle.x + x),
      ),
      y: Math.min(window.innerHeight - keepVisible, Math.max(0, middle.y + y)),
    };
    at.current = { x: kept.x - middle.x, y: kept.y - middle.y };
    dialog.style.translate = `${at.current.x}px ${at.current.y}px`;
  };

  useEffect(() => {
    // One never moved is the middle's own to keep.
    const resized = () => (at.current.x || at.current.y) && place(at.current.x, at.current.y);
    window.addEventListener("resize", resized);
    return () => window.removeEventListener("resize", resized);
  });

  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    event.currentTarget.removeAttribute("data-dragging");
  };
  return {
    ref: inside,
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      const target = event.target as Element;
      const held = target.closest(bar);
      if (event.button !== 0 || !held || !event.currentTarget.contains(held)) return;
      const own = target.closest(pressed);
      if (own && held.contains(own) && own !== held) return;
      drag.current = {
        pointer: event.pointerId,
        x: event.clientX - at.current.x,
        y: event.clientY - at.current.y,
      };
      // The bar takes the pointer: a drag shows the cursor of what holds it.
      held.setPointerCapture(event.pointerId);
      event.currentTarget.setAttribute("data-dragging", "");
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const from = drag.current;
      if (from?.pointer === event.pointerId) place(event.clientX - from.x, event.clientY - from.y);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
}
