/** The line between two parts of the explorer, dragged to give one of them the width wanted. */
import { splitGutter } from "@membrillo/design/styles/split";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMove } from "react-aria";
import { useExplorer } from "./explorer-context.ts";

/** Where the session keeps the sidebar's width. */
export const sideKey = "panels:side";

/** A panel's width as the viewer left it (the session's), undefined until they move its edge. */
export function usePanelWidth(key: string) {
  const { model, state } = useExplorer();
  const kept = state.viewState?.[key];
  const width = kept?.version === 1 && typeof kept.value === "number" ? kept.value : undefined;
  const set = (next: number | undefined) => {
    const { [key]: _, ...others } = model.snapshot().viewState ?? {};
    model.update({
      viewState: next === undefined ? others : { ...others, [key]: { version: 1, value: next } },
    });
  };
  return [width, set] as const;
}

/**
 * Dragged (the arrows too, Shift for bigger steps) it resizes the panel `before` or `after` it; a
 * double click or Enter gives the panel back its own width.
 */
export function ExplorerEdge({
  label,
  width,
  onResize,
  limits,
  panel = "before",
  className,
}: {
  label: string;
  width: number | undefined;
  onResize: (width: number | undefined) => void;
  limits: (edge: HTMLElement) => readonly [min: number, max: number];
  panel?: "before" | "after";
  className?: string;
}) {
  const edge = useRef<HTMLDivElement>(null);
  const from = useRef(0);
  const [dragging, setDragging] = useState(false);
  const sign = panel === "before" ? 1 : -1;
  const drawn = (line: Element) =>
    (panel === "before"
      ? line.previousElementSibling
      : line.nextElementSibling
    )?.getBoundingClientRect().width ?? 0;
  const resize = (line: HTMLElement, next: number) => {
    const [min, max] = limits(line);
    onResize(Math.round(Math.max(min, Math.min(max, next))));
  };
  // A frame under the pointer would take the drag's moves for its own page.
  const holdFrames = (held: boolean) => {
    if (held) document.documentElement.setAttribute("data-explorer-resizing", "");
    else document.documentElement.removeAttribute("data-explorer-resizing");
  };
  // An edge gone mid-drag (its column's folder changed) gets no end of the move.
  useEffect(() => () => holdFrames(false), []);
  // A panel at its own width (none given) is said at the width it is drawn, followed as it
  // changes (the window narrowing), with the range its limits allow.
  const [measured, setMeasured] = useState<number>();
  const [range, setRange] = useState<readonly [min: number, max: number]>();
  useLayoutEffect(() => {
    const line = edge.current;
    const panelOf =
      line && (panel === "before" ? line.previousElementSibling : line.nextElementSibling);
    if (!line) return;
    const read = () => {
      setRange(limits(line));
      if (width === undefined) setMeasured(Math.round(drawn(line)));
    };
    read();
    if (!panelOf || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(read);
    watch.observe(panelOf);
    return () => watch.disconnect();
  }, [width, panel]);
  const { moveProps } = useMove({
    onMoveStart() {
      setDragging(true);
      holdFrames(true);
    },
    onMove({ deltaX, pointerType }) {
      if (pointerType === "keyboard" || !edge.current) return;
      from.current += sign * deltaX;
      resize(edge.current, from.current);
    },
    onMoveEnd() {
      setDragging(false);
      holdFrames(false);
    },
  });
  return (
    <div
      {...moveProps}
      ref={edge}
      className={className ? `${splitGutter} ${className}` : splitGutter}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width ?? measured ?? 0}
      aria-valuemin={range?.[0]}
      aria-valuemax={range?.[1]}
      aria-valuetext={width === undefined ? "its own width" : `${width} pixels`}
      data-dragging={dragging || undefined}
      // Where the drag starts from: the panel as it is drawn, whether or not it was given a width.
      onPointerDownCapture={(event) => {
        from.current = drawn(event.currentTarget);
      }}
      onDoubleClick={() => onResize(undefined)}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 64 : 16;
        const now = width ?? drawn(event.currentTarget);
        if (event.key === "ArrowRight") resize(event.currentTarget, now + sign * step);
        else if (event.key === "ArrowLeft") resize(event.currentTarget, now - sign * step);
        else if (event.key === "Enter") onResize(undefined);
        else return;
        event.preventDefault();
      }}
    />
  );
}
