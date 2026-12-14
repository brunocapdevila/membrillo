import type { ReactNode } from "react";
import * as css from "@membrillo/design/styles/workbench";

export interface WorkbenchProps {
  menuBar?: ReactNode;
  toolbar?: ReactNode;
  statusBar?: ReactNode;
  /** The main area: usually a DockView, with a WindowLayer over it. */
  children: ReactNode;
}

/** The editor frame: menu bar, toolbar and status bar around the main area, each optional. */
export function Workbench({ menuBar, toolbar, statusBar, children }: WorkbenchProps) {
  return (
    <div className={css.shell}>
      {menuBar}
      {toolbar && <div className={css.toolbarRegion}>{toolbar}</div>}
      <main className={css.main}>{children}</main>
      {statusBar}
    </div>
  );
}

/** The strip along the bottom: items on the left, then `end` items on the right. */
export function StatusBar({ children, end }: { children?: ReactNode; end?: ReactNode }) {
  return (
    <footer className={css.statusBar}>
      {children}
      <span className={css.statusSpacer} />
      {end}
    </footer>
  );
}
