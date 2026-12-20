import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { PanelElements } from "./panel-elements.ts";
import { createStore, useStore } from "./store.ts";
import * as css from "@membrillo/design/styles/workbench";

/**
 * Internal channel: one a panel, for as long as its dock. What the panel composes is drawn in
 * `host`, an element of its own the group showing the panel puts in its header.
 */
export function createDockHeaderChannel(host: HTMLElement | null = null) {
  if (host) host.style.display = "contents";
  const state = createStore<{ host: HTMLElement | null; occupied: boolean }>({
    host,
    occupied: false,
  });
  let owners = 0;
  return {
    state,
    claim() {
      if (++owners === 1) state.set({ ...state.get(), occupied: true });
      return () => {
        if (--owners === 0) state.set({ ...state.get(), occupied: false });
      };
    },
  };
}

const inline = createDockHeaderChannel();
export const DockHeaderScope = createContext<ReturnType<typeof createDockHeaderChannel> | null>(
  null,
);

/**
 * Compose content into the enclosing dock panel's existing header. The
 * portal retains the content's React context (for example document tabs),
 * and its host remains mounted while another dock panel is selected.
 * Outside a DockView panel, children render inline.
 */
export function DockPanelHeader({ children }: { children?: ReactNode }) {
  const channel = useContext(DockHeaderScope);
  const { host } = useStore(channel?.state ?? inline.state);
  const anchor = useRef<HTMLSpanElement>(null);
  const [connected, setConnected] = useState(false);
  useLayoutEffect(() => {
    // Collection builders render children in a disconnected template to
    // discover their items. Keep that pass inline, so it cannot escape into
    // the visible header and can still collect nested tabs correctly.
    const mounted = anchor.current?.isConnected ?? false;
    setConnected(mounted);
    if (mounted) return channel?.claim();
  }, [channel]);
  if (!channel) return children;
  return (
    <span ref={anchor} style={{ display: "contents" }}>
      {connected && host
        ? createPortal(<div className={css.headerContent}>{children}</div>, host)
        : children}
    </span>
  );
}

/** Where a panel's composed header shows, in the header of the group it is in. */
export function DockHeaderHost({
  channel,
  panel,
  active,
  elements,
}: {
  channel: ReturnType<typeof createDockHeaderChannel>;
  panel: string;
  active: boolean;
  elements: PanelElements;
}) {
  const { host, occupied } = useStore(channel.state);
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // A collection's disconnected copy of a header must never take it from the live one.
    if (host && place.current?.isConnected) return elements.show(host, place.current);
  }, [host, elements]);
  const hidden = !active || !occupied;
  return (
    <div
      ref={place}
      className={css.headerSlot}
      data-dock-header={panel}
      hidden={hidden}
      inert={hidden || undefined}
    />
  );
}
