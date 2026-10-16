import { Button } from "membrillo-ui";
import { useRef, type ReactNode } from "react";
import { createStore, useStore, type Store } from "./store.ts";
import { Window } from "./window.tsx";
import * as css from "./workbench.css.ts";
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
 * maximise, close. `render` draws a window's content by id.
 */
export function WindowLayer({
  store,
  render,
}: {
  store: WindowStore;
  render: (id: string) => ReactNode;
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
            {render(window.id)}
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
