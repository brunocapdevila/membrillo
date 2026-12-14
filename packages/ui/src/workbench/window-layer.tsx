import { Button } from "../index.ts";
import { useRef, type ReactNode } from "react";
import { PanelBoundary, type PanelError } from "./panel-boundary.tsx";
import { createStore, useStore, type Store } from "./store.ts";
import { Window } from "./window.tsx";
import * as css from "@membrillo/design/styles/workbench";
import {
  closeWindow,
  focusWindow,
  minimizeWindow,
  openWindow,
  placeWindow,
  restoreWindow,
  toggleMaximized,
  type WindowState,
} from "./windows.ts";

export type WindowStore = Store<WindowState[]>;

export const createWindowStore = (windows: WindowState[] = []): WindowStore => createStore(windows);

/** Opens a window from anywhere: `open(store, { id, title, x, y, width, height })`. */
export const open = (store: WindowStore, window: Parameters<typeof openWindow>[1]) =>
  store.set((windows) => openWindow(windows, window));

/**
 * Floating windows over their parent: drag, resize, minimise to the tray,
 * maximise, close. `render` draws a window's content by id. A window whose content throws while
 * it is drawn shows what happened and a "Try again" in its place (`onError` told), the others
 * going on.
 */
export function WindowLayer({
  store,
  render,
  onError,
}: {
  store: WindowStore;
  render: (id: string) => ReactNode;
  onError?: PanelError;
}) {
  const windows = useStore(store);
  const layer = useRef<HTMLDivElement>(null);
  const area = () => {
    const box = layer.current?.getBoundingClientRect();
    return { x: 0, y: 0, width: box?.width ?? 0, height: box?.height ?? 0 };
  };
  const minimized = windows.filter((window) => window.minimized);
  return (
    <div ref={layer} className={css.windowLayer}>
      {windows
        .filter((window) => !window.minimized)
        .map((window) => (
          <Window
            key={window.id}
            title={window.title}
            rect={window}
            area={area}
            others={() => windows.filter((w) => w.id !== window.id && !w.minimized)}
            zIndex={window.z}
            maximized={window.maximized}
            onRectChange={(rect) => store.set((all) => placeWindow(all, window.id, rect, area()))}
            onFocus={() => store.set((all) => focusWindow(all, window.id))}
            onMinimize={() => store.set((all) => minimizeWindow(all, window.id))}
            onToggleMaximize={() => store.set((all) => toggleMaximized(all, window.id))}
            onClose={() => store.set((all) => closeWindow(all, window.id))}
          >
            <PanelBoundary panel={window.id} title={window.title} onError={onError}>
              <WindowContent id={window.id} render={render} />
            </PanelBoundary>
          </Window>
        ))}
      {minimized.length > 0 && (
        <div className={css.tray} aria-label="Minimised windows">
          {minimized.map((window) => (
            <Button
              key={window.id}
              size="sm"
              onPress={() => store.set((all) => restoreWindow(all, window.id))}
            >
              {window.title}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A window's content, drawn inside its boundary: what `render` throws stops that window alone. */
function WindowContent({ id, render }: { id: string; render: (id: string) => ReactNode }) {
  return <>{render(id)}</>;
}
