import { Button } from "../index.ts";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  fitRect,
  gridSpacing,
  homeView,
  panBy,
  zoomAt,
  zoomStep,
  type Point,
  type View,
} from "./viewport.ts";
import * as css from "@membrillo/design/styles/workbench";
import type { Rect } from "./windows.ts";

export interface ViewportProps {
  /** The view, for a controlled viewport. */
  view?: View;
  defaultView?: View;
  onViewChange?: (view: View) => void;
  /** The world's content, laid out in world units from its origin. */
  children?: ReactNode;
  /** What "fit" shows whole: the content's bounds in world units. */
  bounds?: Rect;
  /** Screen-space content over the world: toolbars, gizmos, a minimap. */
  overlay?: ReactNode;
  /** Whether a grid is drawn under the world; true by default. */
  grid?: boolean;
  /** Whether a plain drag pans, as in a viewer; otherwise middle-drag or Space+drag do. */
  panWithPrimary?: boolean;
  /** Zoom buttons and the zoom level in a corner; true by default. */
  controls?: boolean;
  "aria-label": string;
}

const keyPan = (shift: boolean) => (shift ? 128 : 32);

/**
 * A pan-and-zoom view of a 2D world, the centre of an editor. The wheel pans,
 * and zooms with Ctrl or ⌘ (and a trackpad's pinch); middle-drag, or a drag
 * with Space held, pans. Focused: arrows pan, + and − zoom, 0 resets, F fits.
 */
export function Viewport({
  view: controlled,
  defaultView = homeView,
  onViewChange,
  children,
  bounds,
  overlay,
  grid = true,
  panWithPrimary = false,
  controls = true,
  "aria-label": label,
}: ViewportProps) {
  const box = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultView);
  const view = controlled ?? own;
  const current = useRef(view);
  current.current = view;
  const [space, setSpace] = useState(false);
  const [panning, setPanning] = useState(false);

  // Read through a ref: the wheel listener is added once and must reach the latest one.
  const notify = useRef(onViewChange);
  notify.current = onViewChange;
  const change = (next: View) => {
    current.current = next;
    setOwn(next);
    notify.current?.(next);
  };
  const centre = (): Point => {
    const rect = box.current?.getBoundingClientRect();
    return { x: (rect?.width ?? 0) / 2, y: (rect?.height ?? 0) / 2 };
  };
  const fit = () => {
    const rect = box.current?.getBoundingClientRect();
    if (bounds && rect) change(fitRect(bounds, rect));
  };

  // The wheel needs a listener that may cancel scrolling: React's is passive.
  useEffect(() => {
    const element = box.current!;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const at = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (event.ctrlKey || event.metaKey)
        change(zoomAt(current.current, Math.exp(-event.deltaY * 0.01), at));
      else change(panBy(current.current, -event.deltaX, -event.deltaY));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const spacing = gridSpacing(view.zoom);
  return (
    <div
      ref={box}
      className={css.viewport}
      role="group"
      aria-roledescription="viewport"
      aria-label={label}
      tabIndex={0}
      data-panning={panning || undefined}
      data-ready-to-pan={space || panWithPrimary || undefined}
      style={
        grid
          ? {
              backgroundSize: `${spacing}px ${spacing}px, ${spacing}px ${spacing}px, ${spacing * 5}px ${spacing * 5}px, ${spacing * 5}px ${spacing * 5}px`,
              backgroundPosition: `${view.x}px ${view.y}px`,
            }
          : { backgroundImage: "none" }
      }
      onPointerDown={(event) => {
        const pans = event.button === 1 || (event.button === 0 && (space || panWithPrimary));
        if (!pans) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setPanning(true);
      }}
      onPointerMove={(event) => {
        if (panning) change(panBy(current.current, event.movementX, event.movementY));
      }}
      onPointerUp={() => setPanning(false)}
      onPointerCancel={() => setPanning(false)}
      onKeyDown={(event) => {
        if (event.key === " " && event.target === event.currentTarget) {
          event.preventDefault();
          setSpace(true);
          return;
        }
        if (event.target !== event.currentTarget) return;
        const step = keyPan(event.shiftKey);
        const pans: Record<string, [number, number]> = {
          ArrowLeft: [step, 0],
          ArrowRight: [-step, 0],
          ArrowUp: [0, step],
          ArrowDown: [0, -step],
        };
        const pan = pans[event.key];
        if (pan) change(panBy(view, ...pan));
        else if (event.key === "+" || event.key === "=") change(zoomAt(view, zoomStep, centre()));
        else if (event.key === "-") change(zoomAt(view, 1 / zoomStep, centre()));
        else if (event.key === "0") change(homeView);
        else if (event.key === "f" || event.key === "F") fit();
        else return;
        event.preventDefault();
      }}
      onKeyUp={(event) => {
        if (event.key === " ") setSpace(false);
      }}
      onBlur={() => setSpace(false)}
    >
      <div
        className={css.viewportWorld}
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
      >
        {children}
      </div>
      {overlay}
      {controls && (
        <div className={css.viewportControls} onPointerDown={(event) => event.stopPropagation()}>
          <Button
            intent="ghost"
            size="xs"
            iconOnly
            aria-label="Zoom out"
            onPress={() => change(zoomAt(view, 1 / zoomStep, centre()))}
          >
            −
          </Button>
          <Button intent="ghost" size="xs" aria-label="Reset zoom" onPress={() => change(homeView)}>
            {Math.round(view.zoom * 100)}%
          </Button>
          <Button
            intent="ghost"
            size="xs"
            iconOnly
            aria-label="Zoom in"
            onPress={() => change(zoomAt(view, zoomStep, centre()))}
          >
            +
          </Button>
          {bounds && (
            <Button intent="ghost" size="xs" aria-label="Fit to content" onPress={fit}>
              Fit
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
