import type { Rect } from "./windows.ts";

/**
 * The dock: panels in tab groups, tab groups in splits. The main area is one
 * such tree, and every floating window holds another, so a panel can go
 * anywhere: among tabs, beside a group, along an area's edge, or out into a
 * window. Plain data, saved and restored as JSON; every operation returns a
 * new layout and leaves the old one untouched.
 */

export type Direction = "row" | "column";

/** A fixed size: pixels, or `rem`, which follow the page's text size. A resize keeps its unit. */
export type Basis = number | `${number}rem`;

interface Sized {
  /**
   * A fixed size along the parent split's axis, as a sidebar keeps
   * its width when the window grows. Unset, the node takes its share.
   */
  basis?: Basis;
  /** A node folded away, its sizing kept for when it opens. */
  collapsed?: boolean;
}

export interface TabGroup extends Sized {
  kind: "tabs";
  id: string;
  panels: string[];
  active: string;
  /** Folded to its header: its tabs shown, its panels not, taking no share of its split. */
  folded?: boolean;
}

export interface Split extends Sized {
  kind: "split";
  id: string;
  direction: Direction;
  children: DockNode[];
  /** Each child's share of what the fixed children leave, summing to 1. */
  sizes: number[];
  /**
   * Its children, divided across it at the same places, share those lines: one moved moves in all
   * of them. At rest while they are divided into different numbers of parts.
   */
  linked?: boolean;
}

export type DockNode = TabGroup | Split;

/** A floating window and the dock inside it. */
export interface FloatingDock extends Rect {
  id: string;
  root: DockNode;
}

export interface Layout {
  root: DockNode | null;
  /** Floating windows, back to front. */
  floating: FloatingDock[];
  /** A group shown alone, filling the main area. */
  maximized?: string | null;
}

/** Where a panel lands on a tab group: among its tabs, or beside it on one side. */
export type Zone = "center" | "left" | "right" | "top" | "bottom";

export type Side = Exclude<Zone, "center">;

/** The main area's id; every other area is a floating window's. */
export const mainArea = "main";

/** The smallest share a split gives one child. */
export const minShare = 0.05;

/** The smallest fixed size, in pixels. */
export const minBasis = 80;

const perRem = 16;

/** A fixed size in pixels, `rem` the page's. */
const pixelsIn = (basis: Basis, rem: number): number =>
  typeof basis === "number" ? basis : parseFloat(basis) * rem;

/** `pixels` as a fixed size in the unit of the one it follows. */
const basisLike = (was: Basis, pixels: number, rem: number): Basis =>
  typeof was === "number" ? pixels : `${Math.round((pixels / rem) * 1000) / 1000}rem`;

/** A fixed size as CSS writes it. */
export const basisCss = (basis: Basis): string =>
  typeof basis === "number" ? `${basis}px` : basis;

/** The size a panel docked to an area's edge starts at. */
export const edgeBasis = { row: 280, column: 200 };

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

const walk = (node: DockNode, visit: (node: DockNode) => void) => {
  visit(node);
  if (node.kind === "split") for (const child of node.children) walk(child, visit);
};

/** The root of every area: the main one first, then the windows back to front. */
const rootsOf = (layout: Layout) => [
  ...(layout.root ? [layout.root] : []),
  ...layout.floating.map((floating) => floating.root),
];

/** Every tab group: the main area's depth first, then each window's. */
export function groupsOf(layout: Layout): TabGroup[] {
  const out: TabGroup[] = [];
  for (const root of rootsOf(layout)) walk(root, (node) => node.kind === "tabs" && out.push(node));
  return out;
}

export const panelsOf = (layout: Layout) => groupsOf(layout).flatMap((group) => group.panels);

/**
 * The panels in sight: each group's active one, but for a group folded or collapsed away. A
 * maximised group is in sight whatever it was (it opens to fill the dock), the rest of the main
 * area behind it; the floating windows stay.
 */
export function panelsInSight(layout: Layout): string[] {
  const inSight = (node: DockNode): string[] => {
    if (takesNoRoom(node)) return [];
    return node.kind === "tabs" ? [node.active] : node.children.flatMap(inSight);
  };
  const whole = groupsOf({ root: layout.root, floating: [] }).find(
    (group) => group.id === layout.maximized,
  );
  const main = whole ? [whole.active] : layout.root ? inSight(layout.root) : [];
  return [...main, ...layout.floating.flatMap(({ root }) => inSight(root))].filter(Boolean);
}

export const groupOf = (layout: Layout, panel: string) =>
  groupsOf(layout).find((group) => group.panels.includes(panel));

/** The area a group is in: the main one, or a window's id. */
export function areaOf(layout: Layout, group: string): string | undefined {
  const has = (root: DockNode) => {
    let found = false;
    walk(root, (node) => (found ||= node.id === group));
    return found;
  };
  if (layout.root && has(layout.root)) return mainArea;
  return layout.floating.find((floating) => has(floating.root))?.id;
}

/** A fresh id with `prefix`, not used anywhere in the layout. */
export function freshId(layout: Layout, prefix: string): string {
  const used = new Set([mainArea, ...layout.floating.map((floating) => floating.id)]);
  for (const root of rootsOf(layout)) walk(root, (node) => used.add(node.id));
  let n = 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

/** Rebuilds every node through `change`, children before their parents, in every area. */
function mapNodes(layout: Layout, change: (node: DockNode) => DockNode): Layout {
  const rebuild = (node: DockNode): DockNode =>
    change(node.kind === "tabs" ? node : { ...node, children: node.children.map(rebuild) });
  return {
    ...layout,
    root: layout.root && rebuild(layout.root),
    floating: layout.floating.map((floating) => ({ ...floating, root: rebuild(floating.root) })),
  };
}

const mapGroups = (layout: Layout, change: (group: TabGroup) => TabGroup) =>
  mapNodes(layout, (node) => (node.kind === "tabs" ? change(node) : node));

/** Rebuilds one area's root: the main one, or a window's. */
function mapArea(layout: Layout, area: string, change: (root: DockNode | null) => DockNode | null) {
  if (area === mainArea) return { ...layout, root: change(layout.root) };
  return {
    ...layout,
    floating: layout.floating.map((floating) =>
      floating.id === area ? { ...floating, root: change(floating.root)! } : floating,
    ),
  };
}

const scaled = (sizes: number[]) => {
  const total = sizes.reduce((sum, size) => sum + size, 0);
  // Only fixed children left, with no share between them: equal ones, for when one is no longer fixed.
  return sizes.map((size) => (total > 0 ? size / total : 1 / sizes.length));
};

/** A node without a fixed size, nor a collapsed one. */
function unsized<T extends DockNode>(node: T): T {
  const { basis: _, collapsed: __, ...rest } = node;
  return rest as T;
}

/** A node sized as `from` is: its fixed size, and whether that is collapsed. */
const sized = <T extends DockNode>(node: T, from: Sized): T => ({
  ...unsized(node),
  ...(from.basis !== undefined && { basis: from.basis }),
  ...(from.collapsed && { collapsed: true }),
});

/**
 * The tidy form of a node: no empty tab groups, no splits of one child, no
 * split inside another of the same direction. Null when nothing is left. A
 * node standing in for its parent takes the parent's fixed size, which is
 * measured along the same axis.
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
    if (tidy.kind === "split" && tidy.direction === node.direction && tidy.basis === undefined) {
      // A same-direction split melts into its parent, keeping proportions.
      children.push(...tidy.children);
      sizes.push(...tidy.sizes.map((share) => share * size));
    } else {
      // Only a column folds its groups: one left in a row is open.
      children.push(node.direction === "column" ? tidy : unfolded(tidy));
      sizes.push(size);
    }
  });
  if (children.length === 0) return null;
  if (children.length === 1) return sized(children[0]!, node);
  return { ...node, children, sizes: scaled(sizes) };
}

/** A node open, if it is a group folded to its header. */
function unfolded(node: DockNode): DockNode {
  if (node.kind !== "tabs" || !node.folded) return node;
  const { folded: _, ...open } = node;
  return open;
}

function tidy(layout: Layout): Layout {
  const out: Layout = {
    root: normalise(layout.root),
    floating: layout.floating.flatMap((floating) => {
      const root = normalise(floating.root);
      return root ? [{ ...floating, root: unsized(unfolded(root)) }] : [];
    }),
  };
  if (out.root) {
    // Root sizing is immaterial, but a lone sidebar can still be collapsed; no column folds it.
    const { basis: _, ...root } = unfolded(out.root);
    out.root = root;
  }
  const maximized = layout.maximized;
  if (maximized && groupsOf(out).some((group) => group.id === maximized)) out.maximized = maximized;
  return out;
}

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

/** Adds a panel to a group, the first group, or as the main area's only group. */
export function addPanel(layout: Layout, panel: string, group?: string): Layout {
  if (panelsOf(layout).includes(panel)) return activate(layout, panel);
  const target = group ?? groupsOf(layout)[0]?.id;
  if (!target) return { ...layout, root: tabs(freshId(layout, "group"), [panel]) };
  return mapGroups(layout, (g) =>
    g.id === target ? { ...g, panels: [...g.panels, panel], active: panel } : g,
  );
}

const axisOf = (zone: Side): Direction => (zone === "left" || zone === "right" ? "row" : "column");
const before = (zone: Side) => zone === "left" || zone === "top";

/** Puts `group` beside the tab group `target`, on the side `zone` names. */
function besides(
  node: DockNode,
  target: string,
  group: TabGroup,
  zone: Side,
  id: string,
): DockNode {
  if (node.kind === "tabs") {
    if (node.id !== target) return node;
    // The new split takes the group's place, and its fixed size.
    const pair = before(zone) ? [group, unsized(node)] : [unsized(node), group];
    return sized(split(id, axisOf(zone), pair, [0.5, 0.5]), node);
  }
  const at = node.children.findIndex((child) => child.kind === "tabs" && child.id === target);
  if (at >= 0 && node.direction === axisOf(zone)) {
    // Beside a child along the split's own axis: halve that child's space.
    const child = node.children[at]!;
    const { basis } = child;
    const half =
      basis === undefined
        ? undefined
        : basisLike(basis, Math.max(minBasis, pixelsIn(basis, perRem) / 2), perRem);
    const share = node.sizes[at]! / 2;
    const children = [...node.children];
    const sizes = [...node.sizes];
    children[at] = sized(child, { basis: half });
    sizes[at] = share;
    const index = before(zone) ? at : at + 1;
    children.splice(index, 0, sized(group, { basis: half }));
    sizes.splice(index, 0, share);
    return { ...node, children, sizes };
  }
  return {
    ...node,
    children: node.children.map((child) => besides(child, target, group, zone, id)),
  };
}

/**
 * Moves a panel onto a tab group in any area: among its tabs (at `index`, or
 * last) for the centre zone, or into a new group beside it for an edge.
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

  const group = tabs(freshId(layout, "group"), [panel]);
  const id = freshId(layout, "split");
  const removed = mapGroups(layout, (g) => without(g, panel));
  return tidy({
    ...removed,
    root: removed.root && besides(removed.root, target, group, zone, id),
    floating: removed.floating.map((floating) => ({
      ...floating,
      root: besides(floating.root, target, group, zone, id),
    })),
  });
}

/**
 * Docks a panel along one edge of an area, the whole length of it, at a
 * fixed size: a sidebar or a bottom panel.
 */
export function dockToEdge(
  layout: Layout,
  panel: string,
  area: string,
  side: Side,
  basis = edgeBasis[axisOf(side)],
): Layout {
  if (!groupOf(layout, panel)) return layout;
  const group = sized(tabs(freshId(layout, "group"), [panel]), { basis });
  const id = freshId(layout, "split");
  const removed = mapGroups(layout, (g) => without(g, panel));
  const docked = mapArea(removed, area, (root) => {
    if (!root) return unsized(group);
    if (root.kind === "split" && root.direction === axisOf(side)) {
      const children = before(side) ? [group, ...root.children] : [...root.children, group];
      const share = 1 / children.length;
      const rest = root.sizes.map((size) => size * (1 - share));
      const sizes = before(side) ? [share, ...rest] : [...rest, share];
      return { ...root, children, sizes };
    }
    return split(id, axisOf(side), before(side) ? [group, root] : [root, group], [0.5, 0.5]);
  });
  return tidy(docked);
}

/** Takes a panel out into a new floating window at `rect`. */
export function floatPanel(layout: Layout, panel: string, rect: Rect): Layout {
  if (!groupOf(layout, panel)) return layout;
  const window: FloatingDock = {
    ...rect,
    id: freshId(layout, "window"),
    root: tabs(freshId(layout, "group"), [panel]),
  };
  const removed = removePanel(layout, panel);
  return { ...removed, floating: [...removed.floating, window] };
}

/** Brings a panel back from a window into the main area: among the first group's tabs. */
export function dockPanel(layout: Layout, panel: string): Layout {
  const first = layout.root && groupsOf({ root: layout.root, floating: [] })[0];
  if (!first) {
    if (!groupOf(layout, panel)) return layout;
    const removed = removePanel(layout, panel);
    return { ...removed, root: tabs(freshId(layout, "group"), [panel]) };
  }
  return movePanel(layout, panel, first.id, "center");
}

/** Moves or resizes a floating window. */
export const placeFloating = (layout: Layout, window: string, rect: Rect): Layout => ({
  ...layout,
  floating: layout.floating.map((floating) =>
    floating.id === window ? { ...floating, ...rect } : floating,
  ),
});

/** Brings a floating window to the front: the last one draws on top. */
export function raiseFloating(layout: Layout, window: string): Layout {
  const found = layout.floating.find((floating) => floating.id === window);
  if (!found || layout.floating.at(-1) === found) return layout;
  return { ...layout, floating: [...layout.floating.filter((f) => f !== found), found] };
}

/** Closes a floating window and every panel in it. */
export const closeFloating = (layout: Layout, window: string): Layout =>
  tidy({ ...layout, floating: layout.floating.filter((floating) => floating.id !== window) });

/** The next child after `index` not folded to its header, or -1. */
const openAfter = (node: Split, index: number) =>
  node.children.findIndex((child, i) => i > index && !(child.kind === "tabs" && child.folded));

/**
 * The boundary after child `index` moved by `delta` pixels, the split being
 * `length` long: between it and the next child not folded, the folded ones between left as they are.
 */
function movedBoundary(
  node: Split,
  index: number,
  delta: number,
  length: number,
  rem: number,
): Split {
  const next = openAfter(node, index);
  const a = node.children[index];
  const b = node.children[next];
  if (!a || !b || length <= 0) return node;
  const children = [...node.children];
  if (a.basis !== undefined || b.basis !== undefined) {
    // The fixed side takes the change; the shared side gives or takes the rest.
    const grown = (basis: Basis, by: number) =>
      basisLike(basis, Math.max(minBasis, pixelsIn(basis, rem) + by), rem);
    if (a.basis !== undefined) children[index] = { ...a, basis: grown(a.basis, delta) };
    if (b.basis !== undefined) children[next] = { ...b, basis: grown(b.basis, -delta) };
    return { ...node, children };
  }
  const sizes = [...node.sizes];
  const shareA = sizes[index]!;
  const shareB = sizes[next]!;
  // The pixels are of what the fixed children leave, which the shared ones' shares divide.
  const { free, shared } = roomOf(node, length, rem);
  const least = minShare * shared;
  const share = (delta / free) * shared;
  const clamped = Math.min(shareB - least, Math.max(least - shareA, share));
  sizes[index] = shareA + clamped;
  sizes[next] = shareB - clamped;
  return { ...node, sizes };
}

/** A node given none of its split's room: collapsed away, or a group folded to its header. */
export const takesNoRoom = (node: DockNode): boolean =>
  !!node.collapsed || (node.kind === "tabs" && !!node.folded);

/** What the fixed children of a split `length` long leave, in pixels, and the sum of the shares of it. */
function roomOf(split: Split, length: number, rem: number) {
  let fixed = 0;
  let shared = 0;
  split.children.forEach((child, i) => {
    // A collapsed child is hidden, a folded one only its header: they take nothing from the others.
    if (takesNoRoom(child)) return;
    if (child.basis === undefined) shared += split.sizes[i]!;
    else fixed += pixelsIn(child.basis, rem);
  });
  return { free: Math.max(1, length - fixed), shared: shared || 1 };
}

/** Each child's pixels along a split `length` long, as the view lays them out. */
function pixelsOf(split: Split, length: number, rem: number): number[] {
  const { free, shared } = roomOf(split, length, rem);
  return split.children.map((child, i) => {
    if (takesNoRoom(child)) return 0;
    if (child.basis !== undefined) return pixelsIn(child.basis, rem);
    return (split.sizes[i]! / shared) * free;
  });
}

/** `node`, `scale` times as long along `direction`: the fixed sizes scale, the shared ones follow. */
function scaledAlong(
  node: DockNode,
  direction: Split["direction"],
  scale: number,
  rem: number,
): DockNode {
  if (node.kind === "tabs") return node;
  const children = node.children.map((child) => {
    const inner = scaledAlong(child, direction, scale, rem);
    return node.direction === direction && child.basis !== undefined && !child.collapsed
      ? // Not clamped: moves arrive one by one, and a clamp would not come back on the way up.
        { ...inner, basis: basisLike(child.basis, pixelsIn(child.basis, rem) * scale, rem) }
      : inner;
  });
  return { ...node, children };
}

export interface ResizeOptions {
  /** Panels nested in the children changed keep their proportions (a drag with Shift). */
  proportional?: boolean;
  /** A `rem` in pixels, the page's: 16 by default. */
  rem?: number;
}

/**
 * Moves the boundary after child `index` of a split by `delta` pixels, the
 * split being `length` pixels long. A fixed child grows or shrinks by the
 * pixels; between two shared children, their shares trade. Neither side
 * shrinks below its minimum. Nested fixed panels keep their pixels, and the
 * shared ones beside them take the change, unless `proportional`.
 */
export function resizeSplit(
  layout: Layout,
  splitId: string,
  index: number,
  delta: number,
  length: number,
  { proportional = false, rem = perRem }: ResizeOptions = {},
): Layout {
  return mapNodes(layout, (node) => {
    if (node.kind === "tabs" || node.id !== splitId) return node;
    const moved = movedBoundary(node, index, delta, length, rem);
    if (!proportional || moved === node) return moved;
    const before = pixelsOf(node, length, rem);
    const after = pixelsOf(moved, length, rem);
    const children = moved.children.map((child, i) =>
      before[i]! > 0 && after[i] !== before[i]
        ? scaledAlong(child, node.direction, after[i]! / before[i]!, rem)
        : child,
    );
    return { ...moved, children };
  });
}

/**
 * The sidebar a group is in: the innermost fixed-size node around it, or the
 * group itself, in whichever area holds it.
 */
export function sidebarOf(layout: Layout, group: string): string | undefined {
  const find = (node: DockNode, around: string | undefined): string | undefined => {
    const fixed = node.basis !== undefined ? node.id : around;
    if (node.kind === "tabs") return node.id === group ? fixed : undefined;
    for (const child of node.children) {
      const found = find(child, fixed);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  for (const root of rootsOf(layout)) {
    const found = find(root, undefined);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** The ids from an area's root down to `id`, or none when it is not there. */
function pathTo(node: DockNode, id: string): string[] {
  if (node.id === id) return [id];
  if (node.kind === "tabs") return [];
  for (const child of node.children) {
    const below = pathTo(child, id);
    if (below.length) return [node.id, ...below];
  }
  return [];
}

/** Shows a panel: its tab active, its group unfolded, and every collapsed sidebar around it open. */
export function revealPanel(layout: Layout, panel: string): Layout {
  const group = groupOf(layout, panel);
  if (!group) return layout;
  const path = new Set(rootsOf(layout).flatMap((root) => pathTo(root, group.id)));
  const shown = mapNodes(activate(layout, panel), (node) =>
    path.has(node.id) && node.collapsed ? sized(node, { basis: node.basis }) : node,
  );
  return group.folded ? toggleFoldedGroup(shown, group.id) : shown;
}

/** Folds a group to its header, or opens it again: its size in its split kept for then. */
export const toggleFoldedGroup = (layout: Layout, group: string): Layout =>
  mapGroups(layout, (g) => {
    if (g.id !== group) return g;
    const { folded, ...rest } = g;
    return folded ? rest : { ...rest, folded: true };
  });

/** Folds a fixed-size node away, or opens it again: a sidebar's toggle. */
export const toggleCollapsedNode = (layout: Layout, node: string): Layout =>
  mapNodes(layout, (n) =>
    n.id === node && n.basis !== undefined
      ? sized(n, { basis: n.basis, collapsed: !n.collapsed })
      : n,
  );

/** Moves a panel's tab `offset` places along its group, stopping at the ends. */
export function moveTab(layout: Layout, panel: string, offset: number): Layout {
  return mapGroups(layout, (group) => {
    const at = group.panels.indexOf(panel);
    if (at < 0) return group;
    const to = Math.min(group.panels.length - 1, Math.max(0, at + offset));
    const panels = group.panels.filter((p) => p !== panel);
    panels.splice(to, 0, panel);
    return { ...group, panels };
  });
}

/** The group `step` places after `group`, around every area, wrapping at the ends. */
export function nextGroup(layout: Layout, group: string, step = 1): string | undefined {
  const ids = groupsOf(layout).map((g) => g.id);
  const at = ids.indexOf(group);
  if (at < 0) return undefined;
  return ids[(at + step + ids.length) % ids.length];
}

/** Shows a main-area group alone, filling the area; again, puts the others back. */
export function toggleMaximizedGroup(layout: Layout, group: string): Layout {
  if (layout.maximized === group) return { ...layout, maximized: null };
  return areaOf(layout, group) === mainArea ? { ...layout, maximized: group } : layout;
}

// Saving and loading.

/** The layout format's version; older ones are read and brought up to date. */
export const layoutVersion = 2;

export const serializeLayout = (layout: Layout) =>
  JSON.stringify({ version: layoutVersion, ...layout });

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isNumber = (value: unknown): value is number => typeof value === "number" && isFinite(value);

const isBasis = (value: unknown): value is Basis =>
  isNumber(value) || (typeof value === "string" && /^\d+(\.\d+)?rem$/.test(value));

const isRect = (value: Record<string, unknown>) =>
  isNumber(value.x) && isNumber(value.y) && isNumber(value.width) && isNumber(value.height);

function isNode(value: unknown): value is DockNode {
  if (!isObject(value) || typeof value.id !== "string") return false;
  if (value.basis !== undefined && !isBasis(value.basis)) return false;
  if (value.collapsed !== undefined && typeof value.collapsed !== "boolean") return false;
  if (value.kind === "tabs")
    return (
      (value.folded === undefined || typeof value.folded === "boolean") &&
      Array.isArray(value.panels) &&
      value.panels.every((panel) => typeof panel === "string") &&
      typeof value.active === "string"
    );
  return (
    value.kind === "split" &&
    (value.linked === undefined || typeof value.linked === "boolean") &&
    (value.direction === "row" || value.direction === "column") &&
    Array.isArray(value.children) &&
    value.children.every(isNode) &&
    Array.isArray(value.sizes) &&
    value.sizes.length === value.children.length &&
    value.sizes.every(isNumber)
  );
}

/**
 * A layout read back from `serializeLayout`'s text, or an older version's,
 * keeping only the panels in `known`. Null when the text is not a layout.
 */
export function parseLayout(text: string, known: readonly string[]): Layout | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (
    !isObject(data) ||
    (data.root !== null && !isNode(data.root)) ||
    !Array.isArray(data.floating)
  )
    return null;
  // Version 1 floated one tab group a window, under `group`.
  const v1 = data.version === undefined;
  const floating: FloatingDock[] = [];
  for (const [i, entry] of data.floating.entries()) {
    if (!isObject(entry) || !isRect(entry)) return null;
    const root = v1 ? entry.group : entry.root;
    if (!isNode(root)) return null;
    const { x, y, width, height } = entry as unknown as Rect;
    floating.push({ x, y, width, height, id: v1 ? `window${i + 1}` : String(entry.id), root });
  }
  const layout: Layout = {
    root: data.root as DockNode | null,
    floating,
    maximized: typeof data.maximized === "string" ? data.maximized : null,
  };
  const keep = new Set(known);
  return tidy(
    mapGroups(layout, (group) => {
      const panels = group.panels.filter((panel) => keep.has(panel));
      return {
        ...group,
        panels,
        active: panels.includes(group.active) ? group.active : (panels[0] ?? ""),
      };
    }),
  );
}
