import type { ReactNode } from "react";
import {
  addPanel,
  freshId,
  groupOf,
  groupsOf,
  minBasis,
  movePanel,
  removePanel,
  revealPanel,
  split,
  tabs,
  type DockNode,
  type Layout,
  type TabGroup,
} from "./dock.ts";

/**
 * An explicit home for a set of panels. Its declared panels keep their rail
 * entries, in order, wherever they are docked; a panel dropped into its group
 * joins the rail after them while it stays there.
 * `id` is the sidebar's tab-group id and must be unique in the layout.
 */
export interface DockSidebar {
  id: string;
  panels: readonly string[];
  /** The edge used when an empty sidebar is recreated; left by default. */
  side?: "left" | "right";
  /** Initial width in pixels; resizing and folding are kept in the Layout. */
  width?: number;
  /** Accessible name of the rail. */
  label?: string;
  /**
   * Those of its panels whose items stand at the rail's end, apart from the others (help, an
   * account): in this order, above `railEnd`.
   */
  endPanels?: readonly string[];
  /**
   * Items of the app's own at the rail's end, under its panels' (`IconRailItem`s: settings, help):
   * there whatever is docked, so the rail shows even with no panel in it.
   */
  railEnd?: ReactNode;
}

/** Use the same declaration for the initial layout and the persistent rail. */
export function sidebarGroup(sidebar: DockSidebar): TabGroup {
  return {
    ...tabs(sidebar.id, [...sidebar.panels]),
    basis: Math.max(minBasis, sidebar.width ?? 260),
  };
}

const groupInMain = (layout: Layout, sidebar: DockSidebar) =>
  groupsOf({ root: layout.root, floating: [] }).find((group) => group.id === sidebar.id);

/**
 * The rail's entries: the declared panels, then any other panel docked in the
 * sidebar's group (dropped there), in its tab order.
 */
export function sidebarPanels(layout: Layout, sidebar: DockSidebar): string[] {
  const guests = (groupInMain(layout, sidebar)?.panels ?? []).filter(
    (panel) => !sidebar.panels.includes(panel),
  );
  return [...sidebar.panels, ...guests];
}

const belongs = (layout: Layout, sidebar: DockSidebar, panel: string) =>
  sidebarPanels(layout, sidebar).includes(panel);

/** Update only this explicitly named region, without changing its sizing. */
function foldSidebar(layout: Layout, sidebar: DockSidebar): Layout {
  const fold = (node: DockNode): DockNode => {
    if (node.kind === "split") return { ...node, children: node.children.map(fold) };
    return node.id === sidebar.id ? { ...node, collapsed: true } : node;
  };
  return { ...layout, root: layout.root && fold(layout.root) };
}

/** Whether the panel is visible in its declared sidebar, rather than elsewhere. */
export function sidebarPanelIsOpen(layout: Layout, sidebar: DockSidebar, panel: string): boolean {
  if (!belongs(layout, sidebar, panel)) return false;
  if (layout.maximized && layout.maximized !== sidebar.id) return false;
  const visible = (node: DockNode): boolean =>
    !node.collapsed &&
    (node.kind === "tabs"
      ? node.id === sidebar.id && node.active === panel
      : node.children.some(visible));
  return !!layout.root && visible(layout.root);
}

/**
 * Opens a panel in its declared sidebar, returning it there if it was moved
 * or floated. Closed panels and empty sidebars can be reopened from the rail.
 * Other groups, widths and floating windows are left to the ordinary dock.
 */
export function showSidebarPanel(layout: Layout, sidebar: DockSidebar, panel: string): Layout {
  if (!belongs(layout, sidebar, panel)) return layout;
  const group = groupInMain(layout, sidebar);
  const source = groupOf(layout, panel);
  if (group) {
    const placed =
      source && source.id !== group.id
        ? movePanel(layout, panel, group.id, "center")
        : addPanel(layout, panel, group.id);
    return revealPanel({ ...placed, maximized: null }, panel);
  }

  // All of the sidebar's tabs may have been closed or dragged away. Rebuild
  // its declared region, without borrowing a different group's identity.
  const remaining = source ? removePanel(layout, panel) : layout;
  const home = { ...sidebarGroup(sidebar), panels: [panel], active: panel };
  const root = remaining.root;
  const right = sidebar.side === "right";
  return {
    ...remaining,
    maximized: null,
    root: !root
      ? home
      : split(freshId(remaining, "split"), "row", right ? [root, home] : [home, root]),
  };
}

/** Active entry folds its own region; every other entry opens its panel there. */
export function toggleSidebarPanel(layout: Layout, sidebar: DockSidebar, panel: string): Layout {
  if (!belongs(layout, sidebar, panel)) return layout;
  return sidebarPanelIsOpen(layout, sidebar, panel)
    ? foldSidebar(layout, sidebar)
    : showSidebarPanel(layout, sidebar, panel);
}
