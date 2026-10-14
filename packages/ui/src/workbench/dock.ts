import type { Rect } from "./windows.ts";

/**
 * The dock: panels in tab groups, tab groups in splits, and tab groups that
 * float in windows. Plain data, saved and restored as JSON; every operation
 * returns a new layout and leaves the old one untouched.
 */

export type Direction = "row" | "column";

export interface TabGroup {
  kind: "tabs";
  id: string;
  panels: string[];
  active: string;
}

export interface Split {
  kind: "split";
  id: string;
  direction: Direction;
  children: DockNode[];
  /** Each child's share of the split, summing to 1. */
  sizes: number[];
}

export type DockNode = TabGroup | Split;

export interface FloatingGroup extends Rect {
  group: TabGroup;
}

export interface Layout {
  root: DockNode | null;
  floating: FloatingGroup[];
}

/** Where a panel lands on a tab group: among its tabs, or beside it on one side. */
export type Zone = "center" | "left" | "right" | "top" | "bottom";

/** The smallest share a split gives one child. */
export const minShare = 0.05;

export const tabs = (id: string, panels: string[], active = panels[0] ?? ""): TabGroup => ({
  kind: "tabs",
  id,
  panels,
  active,
});

export function split(
  id: string,
  direction: Direction,
  children: DockNode[],
  sizes?: number[],
): Split {
  return {
    kind: "split",
    id,
    direction,
    children,
    sizes: sizes ?? children.map(() => 1 / children.length),
  };
}

/** Every tab group: docked first, depth first, then floating. */
export function groupsOf(layout: Layout): TabGroup[] {
  const out: TabGroup[] = [];
  const walk = (node: DockNode) => {
    if (node.kind === "tabs") out.push(node);
    else node.children.forEach(walk);
  };
  if (layout.root) walk(layout.root);
  return [...out, ...layout.floating.map((floating) => floating.group)];
}

export const panelsOf = (layout: Layout) => groupsOf(layout).flatMap((group) => group.panels);

export const groupOf = (layout: Layout, panel: string) =>
  groupsOf(layout).find((group) => group.panels.includes(panel));

/** A fresh id with `prefix`, not used anywhere in the layout. */
export function freshId(layout: Layout, prefix: string): string {
  const used = new Set<string>();
  const walk = (node: DockNode) => {
    used.add(node.id);
    if (node.kind === "split") node.children.forEach(walk);
  };
  if (layout.root) walk(layout.root);
  for (const floating of layout.floating) used.add(floating.group.id);
  let n = 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

/** Rebuilds every tab group through `change`, docked and floating alike. */
function mapGroups(layout: Layout, change: (group: TabGroup) => TabGroup): Layout {
  const walk = (node: DockNode): DockNode =>
    node.kind === "tabs" ? change(node) : { ...node, children: node.children.map(walk) };
  return {
    root: layout.root && walk(layout.root),
    floating: layout.floating.map((floating) => ({ ...floating, group: change(floating.group) })),
  };
}

const scaled = (sizes: number[]) => {
  const total = sizes.reduce((sum, size) => sum + size, 0);
  return sizes.map((size) => size / total);
};

/**
 * The tidy form of a node: no empty tab groups, no splits of one child, no
 * split inside another of the same direction. Null when nothing is left.
 */
export function normalise(node: DockNode | null): DockNode | null {
  if (!node) return null;
  if (node.kind === "tabs") return node.panels.length > 0 ? node : null;
  const children: DockNode[] = [];
  const sizes: number[] = [];
  node.children.forEach((child, i) => {
    const tidy = normalise(child);
    if (!tidy) return;
    const size = node.sizes[i]!;
    if (tidy.kind === "split" && tidy.direction === node.direction) {
      // A same-direction split melts into its parent, keeping proportions.
      children.push(...tidy.children);
      sizes.push(...tidy.sizes.map((share) => share * size));
    } else {
      children.push(tidy);
      sizes.push(size);
    }
  });
  if (children.length === 0) return null;
  if (children.length === 1) return children[0]!;
  return { ...node, children, sizes: scaled(sizes) };
}

const tidy = (layout: Layout): Layout => ({
  root: normalise(layout.root),
  floating: layout.floating.filter((floating) => floating.group.panels.length > 0),
});

/** Shows a panel's tab in its group. */
export const activate = (layout: Layout, panel: string) =>
  mapGroups(layout, (group) =>
    group.panels.includes(panel) ? { ...group, active: panel } : group,
  );

/** A group without `panel`; the tab beside it becomes active if it was. */
function without(group: TabGroup, panel: string): TabGroup {
  const at = group.panels.indexOf(panel);
  if (at < 0) return group;
  const panels = group.panels.filter((p) => p !== panel);
  const active =
    group.active === panel ? (panels[Math.min(at, panels.length - 1)] ?? "") : group.active;
  return { ...group, panels, active };
}

/** Takes a panel out of the layout, tidying away what it leaves empty. */
export const removePanel = (layout: Layout, panel: string) =>
  tidy(mapGroups(layout, (group) => without(group, panel)));

/** Adds a panel to a group, the active group's first, or as the whole layout. */
export function addPanel(layout: Layout, panel: string, group?: string): Layout {
  if (panelsOf(layout).includes(panel)) return activate(layout, panel);
  const target = group ?? groupsOf(layout)[0]?.id;
  if (!target) return { ...layout, root: tabs(freshId(layout, "group"), [panel]) };
  return mapGroups(layout, (g) =>
    g.id === target ? { ...g, panels: [...g.panels, panel], active: panel } : g,
  );
}

const axisOf = (zone: Zone): Direction => (zone === "left" || zone === "right" ? "row" : "column");
const before = (zone: Zone) => zone === "left" || zone === "top";

/** Puts `group` beside the tab group `target`, on the side `zone` names. */
function besides(
  node: DockNode,
  target: string,
  group: TabGroup,
  zone: Zone,
  id: string,
): DockNode {
  if (node.kind === "tabs") {
    if (node.id !== target) return node;
    return split(id, axisOf(zone), before(zone) ? [group, node] : [node, group], [0.5, 0.5]);
  }
  const at = node.children.findIndex((child) => child.kind === "tabs" && child.id === target);
  if (at >= 0 && node.direction === axisOf(zone)) {
    // Beside a child along the split's own axis: share that child's space.
    const share = node.sizes[at]! / 2;
    const children = [...node.children];
    const sizes = [...node.sizes];
    sizes[at] = share;
    const index = before(zone) ? at : at + 1;
    children.splice(index, 0, group);
    sizes.splice(index, 0, share);
    return { ...node, children, sizes };
  }
  return {
    ...node,
    children: node.children.map((child) => besides(child, target, group, zone, id)),
  };
}

/**
 * Moves a panel onto a tab group: among its tabs (at `index`, or last) for
 * the centre zone, or into a new group beside it for an edge.
 */
export function movePanel(
  layout: Layout,
  panel: string,
  target: string,
  zone: Zone,
  index?: number,
): Layout {
  const source = groupOf(layout, panel);
  const destination = groupsOf(layout).find((group) => group.id === target);
  if (!source || !destination) return layout;
  // Its own group's edge, when it is alone there: nothing would change.
  if (source.id === target && zone !== "center" && source.panels.length === 1) return layout;

  if (zone === "center") {
    const moved = mapGroups(layout, (group) => {
      if (group.id !== target) return without(group, panel);
      const panels = group.panels.filter((p) => p !== panel);
      panels.splice(index ?? panels.length, 0, panel);
      return { ...group, panels, active: panel };
    });
    return tidy(moved);
  }

  // A floating window holds one tab group: its edges join its tabs.
  if (layout.floating.some((floating) => floating.group.id === target))
    return movePanel(layout, panel, target, "center", index);

  const group = tabs(freshId(layout, "group"), [panel]);
  const removed = mapGroups(layout, (g) => without(g, panel));
  const root = removed.root && besides(removed.root, target, group, zone, freshId(layout, "split"));
  return tidy({ ...removed, root });
}

/** Takes a panel out into a floating window at `rect`. */
export function floatPanel(layout: Layout, panel: string, rect: Rect): Layout {
  if (!groupOf(layout, panel)) return layout;
  const group = tabs(freshId(layout, "group"), [panel]);
  const removed = removePanel(layout, panel);
  return { ...removed, floating: [...removed.floating, { ...rect, group }] };
}

/** Moves or resizes a floating group's window. */
export const placeFloating = (layout: Layout, group: string, rect: Rect): Layout => ({
  ...layout,
  floating: layout.floating.map((floating) =>
    floating.group.id === group ? { ...floating, ...rect } : floating,
  ),
});

/** Brings a floating group's window to the front: the last one draws on top. */
export function raiseFloating(layout: Layout, group: string): Layout {
  const window = layout.floating.find((floating) => floating.group.id === group);
  if (!window || layout.floating.at(-1) === window) return layout;
  return { ...layout, floating: [...layout.floating.filter((f) => f !== window), window] };
}

/**
 * Moves the boundary after child `index` of a split by `delta` (a share of
 * the split), never shrinking either neighbour below `minShare`.
 */
export function resizeSplit(layout: Layout, splitId: string, index: number, delta: number): Layout {
  const walk = (node: DockNode): DockNode => {
    if (node.kind === "tabs") return node;
    if (node.id !== splitId) return { ...node, children: node.children.map(walk) };
    const sizes = [...node.sizes];
    const a = sizes[index];
    const b = sizes[index + 1];
    if (a === undefined || b === undefined) return node;
    const clamped = Math.min(b - minShare, Math.max(minShare - a, delta));
    sizes[index] = a + clamped;
    sizes[index + 1] = b - clamped;
    return { ...node, sizes };
  };
  return { ...layout, root: layout.root && walk(layout.root) };
}
