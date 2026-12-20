/** What each node of a dock is given: its size, a strip with its title, or nothing. Pure. */
import type { Direction, DockNode, Layout, Split } from "./dock.ts";

export type Room = "open" | "strip" | "none";

export type Rooms = ReadonlyMap<string, Room>;

/** A node's room by itself, whatever is maximised: a split is a strip once all it shows are. */
export function roomOf(node: DockNode): Room {
  if (node.collapsed) return "none";
  if (node.kind === "tabs") return node.folded ? "strip" : "open";
  const inside = node.children.map(roomOf);
  return inside.includes("strip") && !inside.includes("open") ? "strip" : "open";
}

/** The nodes from `node` down to the one called `id`; none when it is not there. */
export function pathTo(node: DockNode, id: string): DockNode[] {
  if (node.id === id) return [node];
  if (node.kind === "tabs") return [];
  for (const child of node.children) {
    const below = pathTo(child, id);
    if (below.length > 0) return [node, ...below];
  }
  return [];
}

/** The split a group fills when maximised along `direction`: the nearest one round it. */
export const splitAlong = (
  root: DockNode | null,
  group: string,
  direction: Direction,
): Split | undefined =>
  (root ? pathTo(root, group) : []).findLast(
    (node): node is Split => node.kind === "split" && node.direction === direction,
  );

/** What is maximised, and how far, as a layout says it. */
export type Maximized = Pick<Layout, "maximized" | "maximizedIn">;

/** How far a group is maximised: the whole dock, or its row or column. */
export type Extent = "dock" | Direction;

/** What a press asking for a direction makes of a group, as `toggleMaximizedGroup` does: none, restored. */
export function extentAfter(
  now: Extent | undefined,
  along: Direction | undefined,
  inRow: boolean,
  inColumn: boolean,
): Extent | undefined {
  const there = along === "row" ? inRow : inColumn;
  const asked = along && there ? along : "dock";
  return now && (asked === "dock" || asked === now) ? undefined : asked;
}

/**
 * The room of each node under `root`. A maximised group's path is open whatever it was: round it
 * the rest has none, or, maximised in its row or column alone, what is beside it there is strips.
 */
export function roomsOf(root: DockNode, { maximized, maximizedIn }: Maximized = {}): Rooms {
  const rooms = new Map<string, Room>();
  const visit = (node: DockNode) => {
    rooms.set(node.id, roomOf(node));
    if (node.kind === "split") node.children.forEach(visit);
  };
  visit(root);
  const path = maximized ? pathTo(root, maximized) : [];
  const along = maximized && maximizedIn && splitAlong(root, maximized, maximizedIn);
  for (const node of path) {
    rooms.set(node.id, "open");
    if (node.kind === "tabs" || (along && node !== along)) continue;
    for (const child of node.children)
      if (!path.includes(child)) rooms.set(child.id, along && !child.collapsed ? "strip" : "none");
  }
  return rooms;
}

/**
 * The panels in sight: each group's active one, where its group is open and nothing round it is
 * folded or collapsed away. A maximised group hides the rest of the main area, not the windows.
 */
export function panelsInSight(layout: Layout): string[] {
  const inSight = (root: DockNode, maximized?: Maximized) => {
    const rooms = roomsOf(root, maximized);
    const visit = (node: DockNode): string[] => {
      if (rooms.get(node.id) !== "open") return [];
      return node.kind === "tabs" ? [node.active] : node.children.flatMap(visit);
    };
    return visit(root);
  };
  return [
    ...(layout.root ? inSight(layout.root, layout) : []),
    ...layout.floating.flatMap(({ root }) => inSight(root)),
  ].filter(Boolean);
}
