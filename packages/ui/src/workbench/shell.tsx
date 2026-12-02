import { Toggle, ToggleGroup, Tooltip, TooltipTrigger } from "membrillo-ui";
import type { Key, ReactNode } from "react";
import * as css from "./workbench.css.ts";

export interface WorkbenchProps {
  menuBar?: ReactNode;
  toolbar?: ReactNode;
  activityBar?: ReactNode;
  statusBar?: ReactNode;
  /** The main area: usually a DockView, with a WindowLayer over it. */
  children: ReactNode;
}

/** The editor frame: menu bar, toolbar, activity bar and status bar around the main area, each optional. */
export function Workbench({ menuBar, toolbar, activityBar, statusBar, children }: WorkbenchProps) {
  return (
    <div className={css.shell}>
      {menuBar}
      {toolbar && <div className={css.toolbarRegion}>{toolbar}</div>}
      {activityBar}
      <main className={css.main}>{children}</main>
      {statusBar}
    </div>
  );
}

export interface Activity {
  id: string;
  label: string;
  icon: ReactNode;
}

/** A column of icon toggles, one selected: which view the side shows. */
export function ActivityBar({
  activities,
  selected,
  onSelect,
}: {
  activities: Activity[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ToggleGroup
      className={css.activityBar}
      orientation="vertical"
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[selected]}
      onSelectionChange={(keys: Set<Key>) => {
        const [first] = keys;
        if (first !== undefined) onSelect(String(first));
      }}
      aria-label="Activities"
    >
      {activities.map((activity) => (
        <TooltipTrigger key={activity.id} delay={500}>
          <Toggle
            id={activity.id}
            size="lg"
            iconOnly
            aria-label={activity.label}
            className={css.activity}
          >
            {activity.icon}
          </Toggle>
          <Tooltip placement="right">{activity.label}</Tooltip>
        </TooltipTrigger>
      ))}
    </ToggleGroup>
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
