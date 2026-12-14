import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { createStore, useStore } from "./store.ts";
import * as css from "@membrillo/design/styles/workbench";

/** Internal channel: the host stays mounted while its panel is inactive. */
export function createDockHeaderChannel() {
  const state = createStore<{ host: HTMLDivElement | null; occupied: boolean }>({
    host: null,
    occupied: false,
  });
  let owners = 0;
  return {
    state,
    attach(this: void, host: HTMLDivElement | null) {
      // A collection's disconnected host must never replace the live one.
      if (!host?.isConnected) return;
      if (state.get().host !== host) state.set({ ...state.get(), host });
      return () => {
        if (state.get().host === host) state.set({ ...state.get(), host: null });
      };
    },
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

/** A persistent host per panel, so switching dock tabs never remounts its tabs. */
export function DockHeaderHost({
  channel,
  panel,
  active,
}: {
  channel: ReturnType<typeof createDockHeaderChannel>;
  panel: string;
  active: boolean;
}) {
  const { occupied } = useStore(channel.state);
  const hidden = !active || !occupied;
  return (
    <div
      ref={channel.attach}
      className={css.headerSlot}
      data-dock-header={panel}
      hidden={hidden}
      inert={hidden || undefined}
    />
  );
}
