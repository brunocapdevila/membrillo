import {
  Button,
  ContextMenu,
  Menu,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Popover,
} from "../index.ts";
import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type SyntheticEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useMove } from "react-aria";
import { Tab, TabList, TabPanel, Tabs } from "react-aria-components";
import {
  activate,
  areaOf,
  closeFloating,
  dockPanel,
  dockToEdge,
  edgeBasis,
  floatPanel,
  groupsOf,
  mainArea,
  movePanel,
  moveTab,
  nextGroup,
  openGroup,
  panelsOf,
  placeFloating,
  raiseFloating,
  removePanel,
  resizeSplit,
  toggleFoldedGroup,
  toggleMaximizedGroup,
  type Direction,
  type DockNode,
  type FloatingDock,
  type Layout,
  type Side,
  type Split,
  type TabGroup,
  type Zone,
} from "./dock.ts";
import {
  type Extent,
  type Maximized,
  panelsInSight,
  pathTo,
  type Rooms,
  roomsOf,
  splitAlong,
} from "./dock-rooms.ts";
import {
  gridOf,
  movedBy,
  partTracksOf,
  sharingLines,
  squeezedTracksOf,
  tracksOf,
} from "./dock-tracks.ts";
import {
  createOwns,
  ElementPlace,
  PanelInside,
  type PanelOwn,
  type PanelOwns,
  type WhenHidden,
} from "./dock-panels.tsx";
import { DockHeaderHost } from "./dock-header.tsx";
import {
  sidebarPanelIsOpen,
  sidebarPanels,
  toggleSidebarPanel,
  type DockSidebar,
} from "./dock-sidebar.ts";
import { createStore, useStore, type Store } from "./store.ts";
import { MinimizeIcon, OpenIcon } from "./icons.tsx";
import { directionOf, MaximizeButton } from "./maximize-button.tsx";
import { type PanelError } from "./panel-boundary.tsx";
import { Window } from "./window.tsx";
import * as css from "@membrillo/design/styles/workbench";
import type { Rect } from "./windows.ts";
import { Icon } from "../icons/icon.tsx";
import { IconRail, IconRailItem, IconRailSpacer } from "../navigation/icon-rail.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";

export interface PanelSpec {
  title: string;
  /**
   * Its mark in a sidebar's rail: drawn there in place of the title, which becomes the button's
   * tooltip and name. Without one the rail writes the title down its length.
   */
  icon?: ReactNode;
  render: () => ReactNode;
  /** Whether it can be closed; true by default. */
  closable?: boolean;
  /**
   * The panel's own buttons, such as a "?" or a filter, at the end of its
   * group's tab strip while it is the active tab (as a view's actions in VS
   * Code). They are not tabs: Tab reaches them after the strip, and the
   * strip's arrows and Delete leave them alone.
   */
  actions?: ReactNode;
  /** What becomes of it out of sight: `keep` (the default) or `pause` (see `WhenHidden`). */
  whenHidden?: WhenHidden;
}

export interface DockViewProps {
  layout: Layout;
  onLayoutChange: (layout: Layout) => void;
  panels: Record<string, PanelSpec>;
  /** Explicit sidebar regions and their persistent panel rails. */
  sidebars?: readonly DockSidebar[];
  /**
   * In a `sections` dock, parts stacked in a column fold to their heading, by a chevron in it
   * (`TabGroup.folded`). Off by default. A `panels` dock's groups all fold, by their minimise.
   */
  foldable?: boolean;
  /**
   * How its groups are drawn. `panels` (the default): each a strip of tabs,
   * as an app's panels. `sections`: the parts of one editor, nested in a
   * panel of the app's own: a group's header a quiet heading (no ×: Delete or
   * its menu close a tab), and a lone panel that does not fold, with nothing
   * in its header, has no header at all.
   */
  variant?: "panels" | "sections";
  /**
   * Told when a panel throws while it is drawn: the panel shows what happened and a "Try again"
   * in its place, the rest going on. For the app's own reporting; React logs it too.
   */
  onPanelError?: PanelError;
  /**
   * Opens a panel apart from this dock, as the app sees fit (a new browser
   * tab of the app showing it): given, a tab's menu offers "Open in a new
   * tab". The layout does not change.
   */
  onOpenApart?: (panel: string) => void;
}

type Target =
  | { kind: "group"; group: string; zone: Zone; index?: number; rect: Rect }
  | { kind: "edge"; area: string; side: Side; rect: Rect };

/** A tab being dragged: where it is, and where it would land. */
interface Drag {
  panel: string;
  x: number;
  y: number;
  target: Target | null;
}

/**
 * What the dock's parts share. The same object while the panels are the same: a change of the
 * layout (a split resized, every pointer move) draws the parts it changes. What a part shows of
 * the layout is therefore a prop of its own; `layout()` is for its handlers.
 */
interface Context extends Pick<PanelOwns, "elements" | "ownOf"> {
  layout: () => Layout;
  change: (layout: Layout) => void;
  panels: Record<string, PanelSpec>;
  sidebars: readonly DockSidebar[];
  foldable: boolean;
  sections: boolean;
  drag: Store<Drag | null>;
  root: RefObject<HTMLDivElement | null>;
  /** The app's `onPanelError`, the same function every render: a panel is not drawn again for it. */
  onPanelError: PanelError;
  /** The app's `onOpenApart`, the same function every render; none when the app gives none. */
  openApart: ((panel: string) => void) | undefined;
}

/** How near an area's edge, in pixels, a dragged tab docks along it. */
const edgeReach = 24;

/** Which part of a group a point is over: an edge within its outer quarter, else the centre. */
function zoneAt(box: DOMRect, x: number, y: number): Zone {
  const fx = (x - box.left) / box.width;
  const fy = (y - box.top) / box.height;
  const edges: [Side, number][] = [
    ["left", fx],
    ["right", 1 - fx],
    ["top", fy],
    ["bottom", 1 - fy],
  ];
  const [zone, distance] = edges.reduce((near, edge) => (edge[1] < near[1] ? edge : near));
  return distance < 0.25 ? zone : "center";
}

/** The edge of an area a point is within reach of, if any. */
function edgeAt(box: DOMRect, x: number, y: number): Side | null {
  const edges: [Side, number][] = [
    ["left", x - box.left],
    ["right", box.right - x],
    ["top", y - box.top],
    ["bottom", box.bottom - y],
  ];
  const [side, distance] = edges.reduce((near, edge) => (edge[1] < near[1] ? edge : near));
  return distance < edgeReach ? side : null;
}

/** The part of a box a zone covers, relative to the dock; an edge's strip for an area. */
function zoneRect(box: DOMRect, root: DOMRect, zone: Zone, strip?: number): Rect {
  const x = box.left - root.left;
  const y = box.top - root.top;
  const { width, height } = box;
  const across = Math.min(strip ?? width / 2, width / 2);
  const down = Math.min(strip ?? height / 2, height / 2);
  switch (zone) {
    case "left":
      return { x, y, width: across, height };
    case "right":
      return { x: x + width - across, y, width: across, height };
    case "top":
      return { x, y, width, height: down };
    case "bottom":
      return { x, y: y + height - down, width, height: down };
    case "center":
      return { x, y, width, height };
  }
}

/** Where a tab dropped on a tab strip goes: before the first tab whose middle is past the pointer. */
function indexAt(strip: Element, x: number): number {
  const tabs = [...strip.querySelectorAll("[role=tab]")];
  const at = tabs.findIndex((tab) => {
    const box = tab.getBoundingClientRect();
    return x < box.left + box.width / 2;
  });
  return at < 0 ? tabs.length : at;
}

/** The window an element of the dock is in, if any: one of a dock nested in a panel is in this one's. */
function floatingAt({ root, layout }: Context, element: Element): string | undefined {
  const { floating } = layout();
  for (let at = element.closest<HTMLElement>("[data-dock-area]"); at;) {
    const id = at.dataset.dockArea!;
    if (at.closest("[data-dock]") === root.current && floating.some((window) => window.id === id))
      return id;
    at = at.parentElement?.closest<HTMLElement>("[data-dock-area]") ?? null;
  }
  return undefined;
}

/** What a dragged tab would land on at a point: an area's edge, a group, or nothing. */
function targetAt(context: Context, x: number, y: number): Target | null {
  const root = context.root.current!;
  const rootBox = root.getBoundingClientRect();
  let over = document.elementFromPoint(x, y);
  // Over a dock nested in one of this one's panels: what holds that dock here.
  while (over && over.closest("[data-dock]") !== root)
    over = over.closest("[data-dock]")?.parentElement ?? null;
  const area = over?.closest<HTMLElement>("[data-dock-area]");
  if (!area || !root.contains(area)) return null;
  const areaBox = area.getBoundingClientRect();
  const side = edgeAt(areaBox, x, y);
  if (side) {
    const along = side === "left" || side === "right" ? "row" : "column";
    return {
      kind: "edge",
      area: area.dataset.dockArea!,
      side,
      rect: zoneRect(areaBox, rootBox, side, edgeBasis[along]),
    };
  }
  const group = over?.closest<HTMLElement>("[data-dock-group]");
  if (!group) return null;
  const box = group.getBoundingClientRect();
  const strip = over?.closest("[data-tab-strip]");
  const zone = strip ? "center" : zoneAt(box, x, y);
  return {
    kind: "group",
    group: group.dataset.dockGroup!,
    zone,
    index: strip ? indexAt(strip, x) : undefined,
    rect: zoneRect(box, rootBox, zone),
  };
}

/** Starts a tab drag once the pointer has moved a few pixels; drops it on release. */
function startTabDrag(event: React.PointerEvent, panel: string, context: Context) {
  if (event.button !== 0) return;
  const origin = { x: event.clientX, y: event.clientY };
  let dragging = false;
  const move = (e: PointerEvent) => {
    if (!dragging && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 5) return;
    dragging = true;
    context.drag.set({
      panel,
      x: e.clientX,
      y: e.clientY,
      target: targetAt(context, e.clientX, e.clientY),
    });
  };
  const finish = (drop: boolean) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("keydown", key, true);
    const drag = context.drag.get();
    context.drag.set(null);
    if (!drop || !dragging || !drag) return;
    const layout = context.layout();
    const target = drag.target;
    if (target?.kind === "edge")
      context.change(dockToEdge(layout, panel, target.area, target.side));
    else if (target)
      context.change(movePanel(layout, panel, target.group, target.zone, target.index));
    else {
      // Dropped on no area: it floats where it was let go, within the dock.
      const root = context.root.current!.getBoundingClientRect();
      const size = { width: 360, height: 260 };
      const within = (at: number, length: number, room: number) =>
        Math.max(0, Math.min(at, room - length));
      context.change(
        floatPanel(layout, panel, {
          x: within(drag.x - root.left - 60, size.width, root.width),
          y: within(drag.y - root.top - 12, size.height, root.height),
          ...size,
        }),
      );
    }
  };
  const up = () => finish(true);
  const key = (e: globalThis.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      finish(false);
    }
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("keydown", key, true);
}

/** Every panel the layout holds, each drawn once in its own element (see `panel-elements.ts`). */
function PanelContents({
  layout,
  panels,
  owns: { ownOf, keepOnly },
  onError,
}: {
  layout: Layout;
  panels: Record<string, PanelSpec>;
  owns: PanelOwns;
  onError: PanelError;
}) {
  useEffect(() => keepOnly(panelsOf(layout)), [layout, keepOnly]);
  const inSight = panelsInSight(layout);
  return panelsOf(layout).map((panel) => {
    const spec = panels[panel];
    return (
      spec && (
        <SpecPanel
          key={panel}
          id={panel}
          spec={spec}
          own={ownOf(panel)}
          shown={inSight.includes(panel)}
          onError={onError}
        />
      )
    );
  });
}

/** A panel of `DockView`'s, memoised: a change of the layout round it does not draw it again. */
const SpecPanel = memo(function SpecPanel({
  spec,
  ...panel
}: {
  id: string;
  spec: PanelSpec;
  own: PanelOwn;
  shown: boolean;
  onError: PanelError;
}) {
  return (
    <PanelInside {...panel} title={spec.title} whenHidden={spec.whenHidden}>
      <PanelRender spec={spec} />
    </PanelInside>
  );
});

/** The panel's own drawing, inside its boundary: what it throws stops it alone. */
function PanelRender({ spec }: { spec: PanelSpec }) {
  return <>{spec.render()}</>;
}

const titleOf = (context: Context, panel: string) => context.panels[panel]?.title ?? panel;
const closable = (context: Context, panel: string) => context.panels[panel]?.closable !== false;

/** The panel a tab or a tab's context menu belongs to. */
const panelAt = (element: Element) =>
  (element.closest("[role=tab]") ?? element).querySelector<HTMLElement>("[data-panel]")?.dataset
    .panel ?? element.closest<HTMLElement>("[data-panel]")?.dataset.panel;

/** Focuses a group's selected tab, or its panel where the group draws no strip (a sidebar's: its rail lists them). */
function focusGroup(root: HTMLElement | null, group: string) {
  const tab = root?.querySelector<HTMLElement>(
    `[data-dock-group="${group}"] [role=tab][aria-selected=true]`,
  );
  if (!tab) return;
  if (!tab.closest("[data-railed]")) return tab.focus();
  const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
  if (!panel) return;
  if (!panel.hasAttribute("tabindex")) panel.tabIndex = -1;
  panel.focus();
}

/** What a tab's context menu offers, for one panel. */
function TabMenu({ panel, group, context }: { panel: string; group: TabGroup; context: Context }) {
  const layout = context.layout();
  const area = areaOf(layout, group.id);
  const at = group.panels.indexOf(panel);
  const others = group.panels.filter((p) => p !== panel && closable(context, p));
  const right = group.panels.slice(at + 1).filter((p) => closable(context, p));
  const run = (key: React.Key) => {
    if (key === "apart") return context.openApart?.(panel);
    const now = context.layout();
    const close = (list: string[]) => list.reduce(removePanel, now);
    const box = context.root.current?.getBoundingClientRect();
    const actions: Record<string, () => Layout> = {
      close: () => removePanel(now, panel),
      others: () => close(others),
      right: () => close(right),
      "split-right": () => movePanel(now, panel, group.id, "right"),
      "split-down": () => movePanel(now, panel, group.id, "bottom"),
      next: () => movePanel(now, panel, nextGroup(now, group.id) ?? group.id, "center"),
      float: () =>
        floatPanel(now, panel, {
          x: (box?.width ?? 600) / 2 - 180,
          y: (box?.height ?? 400) / 2 - 130,
          width: 360,
          height: 260,
        }),
      dock: () => dockPanel(now, panel),
      maximize: () => toggleMaximizedGroup(now, group.id),
      "maximize-row": () => toggleMaximizedGroup(now, group.id, "row"),
      "maximize-column": () => toggleMaximizedGroup(now, group.id, "column"),
    };
    context.change(actions[String(key)]!());
  };
  return (
    <Menu onAction={run} autoFocus="first" aria-label={`${titleOf(context, panel)} tab`}>
      <MenuItem id="close" isDisabled={!closable(context, panel)}>
        Close
      </MenuItem>
      <MenuItem id="others" isDisabled={others.length === 0}>
        Close others
      </MenuItem>
      <MenuItem id="right" isDisabled={right.length === 0}>
        Close to the right
      </MenuItem>
      <MenuSeparator />
      <MenuItem id="split-right" isDisabled={group.panels.length < 2}>
        Split right
      </MenuItem>
      <MenuItem id="split-down" isDisabled={group.panels.length < 2}>
        Split down
      </MenuItem>
      <MenuItem id="next" isDisabled={groupsOf(layout).length < 2}>
        Move to next group
      </MenuItem>
      <MenuSeparator />
      {area === mainArea ? (
        <MenuItem id="float">Float in a window</MenuItem>
      ) : (
        <MenuItem id="dock">Dock in the main area</MenuItem>
      )}
      {context.openApart && <MenuItem id="apart">Open in a new tab</MenuItem>}
      {area === mainArea && (
        <MenuItem id="maximize">
          {layout.maximized === group.id ? "Restore group" : "Maximise group"}
        </MenuItem>
      )}
      {area === mainArea &&
        layout.maximized !== group.id &&
        splitAlong(layout.root, group.id, "row") && (
          <MenuItem id="maximize-row">Maximise in its row</MenuItem>
        )}
      {area === mainArea &&
        layout.maximized !== group.id &&
        splitAlong(layout.root, group.id, "column") && (
          <MenuItem id="maximize-column">Maximise in its column</MenuItem>
        )}
    </Menu>
  );
}

/** A tab strip that scrolls: a button lists every tab once some are out of sight. */
function useOverflow(strip: RefObject<HTMLDivElement | null>, deps: unknown[]) {
  const [overflowing, setOverflowing] = useState(false);
  useLayoutEffect(() => {
    const element = strip.current;
    if (!element) return;
    const measure = () => setOverflowing(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return overflowing;
}

/** An attribute there only when `on`. */
const flag = (on: boolean | undefined) => on || undefined;

/** A group's fold, when it has one: its panels out of sight, its header kept, or back again. */
function FoldButton({
  group,
  context,
  shown,
  strip,
}: {
  group: TabGroup;
  context: Context;
  shown: boolean;
  strip: boolean;
}) {
  if (!shown) return null;
  const title = titleOf(context, group.active);
  return (
    <Button
      intent="ghost"
      size="xs"
      iconOnly
      className={css.foldButton}
      aria-label={`${strip ? "Unfold" : "Fold"} ${title}`}
      aria-expanded={!strip}
      data-fold={group.id}
      onPress={() => context.change(foldOrOpen(context.layout(), group.id, strip))}
    >
      <Icon nodes={lucideNodes[strip ? "chevron-right" : "chevron-down"]} size={12} />
    </Button>
  );
}

/** A group's layout after its fold is pressed: a strip opens, whatever made it one. */
const foldOrOpen = (layout: Layout, group: string, strip: boolean) =>
  strip ? openGroup(layout, group) : toggleFoldedGroup(layout, group);

/**
 * A section that folds is a heading to click, anywhere but its own buttons; Enter or
 * Space on its tab does the same (its fold button is the toggle's name and state).
 */
function sectionFold(group: TabGroup, context: Context, foldable: boolean, strip: boolean) {
  const headingFolds = context.sections && (foldable || strip);
  const toggleFold = () => context.change(foldOrOpen(context.layout(), group.id, strip));
  const onHeadingClick = (event: React.MouseEvent) => {
    const target = event.target as Element;
    if (!headingFolds || target.closest("button, [data-panel-actions], [data-panel]")) return;
    toggleFold();
  };
  return { headingFolds, toggleFold, onHeadingClick };
}

/**
 * Whether a group's header keeps its row. A sidebar's group, every panel in it one of its
 * rail's: the rail picks the panel, so the strip would only list them twice; what is left
 * of the header (the active panel's actions, a header it composes: `filled`) keeps its
 * row, with neither there is none (`railed` "bare"). Maximised, the rails are hidden: the
 * strip is back, to pick a panel and to restore by. A section alone, unfoldable, with
 * nothing in its header has no row either (`bare`). A strip is its header: it always has one.
 */
function headerRow(
  group: TabGroup,
  context: Context,
  foldable: boolean,
  filled: boolean,
  maximized: boolean,
  strip: boolean,
) {
  if (strip) return {};
  // A panel dropped there is on the rail too, but keeps its tab: the way to drag it out.
  const inRail = context.sidebars.some(
    (sidebar) =>
      sidebar.id === group.id && group.panels.every((panel) => sidebar.panels.includes(panel)),
  );
  const railed = !maximized && inRail ? (filled ? "" : "bare") : undefined;
  const bare = context.sections && !maximized && !foldable && group.panels.length === 1 && !filled;
  return { railed, bare };
}

interface GroupViewProps {
  group: TabGroup;
  context: Context;
  /** Whether it fills the dock. */
  /** How far it is maximised, if it is. */
  maximized?: Extent;
  /** Whether it is in a floating window. */
  floating?: boolean;
  /** Whether its header has a fold (a group in a column of a foldable dock). */
  foldable?: boolean;
  /** Whether it is a part of a `sections` dock's column, as tall as its content. */
  accordion?: boolean;
  /** Drawn as a strip: the direction it is thin along. */
  strip?: Direction;
  /** Its area's only group: nothing is beside it to fold for. */
  alone?: boolean;
  /** Whether a row, or a column, is round it. */
  inRow?: boolean;
  inColumn?: boolean;
}

/** Whether two groups show the same: all but its size and its fold, which are its split's to say. */
const sameShown = (a: TabGroup, b: TabGroup) =>
  a.id === b.id &&
  a.active === b.active &&
  a.panels.length === b.panels.length &&
  a.panels.every((panel, i) => panel === b.panels[i]);

const GroupView = memo(
  DrawnGroup,
  ({ group: a, ...before }, { group: b, ...after }) =>
    sameShown(a, b) &&
    before.context === after.context &&
    before.maximized === after.maximized &&
    before.strip === after.strip &&
    !!before.alone === !!after.alone &&
    !!before.inRow === !!after.inRow &&
    !!before.inColumn === !!after.inColumn &&
    !!before.floating === !!after.floating &&
    !!before.foldable === !!after.foldable &&
    !!before.accordion === !!after.accordion,
);

/** Every tab of a strip too long to show them, in a menu. */
function AllTabs({ group, context }: { group: TabGroup; context: Context }) {
  return (
    <MenuTrigger>
      <Button
        intent="ghost"
        size="xs"
        iconOnly
        aria-label="All tabs"
        className={css.overflowButton}
      >
        ⌄
      </Button>
      <Popover placement="bottom end">
        <Menu
          aria-label="All tabs"
          selectionMode="single"
          selectedKeys={[group.active]}
          onAction={(key) => context.change(activate(context.layout(), String(key)))}
        >
          {group.panels.map((panel) => (
            <MenuItem key={panel} id={panel}>
              {titleOf(context, panel)}
            </MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

function DrawnGroup({
  group,
  context,
  maximized,
  floating = false,
  foldable = false,
  accordion = false,
  strip: thin,
  alone = false,
  inRow = false,
  inColumn = false,
}: GroupViewProps) {
  const folded = !!thin;
  const strip = useRef<HTMLDivElement>(null);
  const activeHeader = useStore(context.ownOf(group.active).header.state);
  const overflowing = useOverflow(strip, [group.panels.length]);
  // The active tab scrolls into sight, however it became active.
  useEffect(() => {
    strip.current
      ?.querySelector(`[data-panel="${CSS.escape(group.active)}"]`)
      ?.closest("[role=tab]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [group.active]);

  const close = (panel: string) => {
    if (closable(context, panel)) context.change(removePanel(context.layout(), panel));
  };
  // Keys on a focused tab: Delete closes it, Alt+Shift+arrows move it along.
  const onKeyDown = (event: KeyboardEvent) => {
    if (!strip.current?.contains(event.target as Node)) return;
    const panel = panelAt(event.target as Element);
    if (!panel) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    // On a section's heading, the tab shown folds; another tab is chosen as ever.
    const pressed = event.key === "Enter" || event.key === " ";
    if (pressed && panel === group.active && (headingFolds || folded)) toggleFold();
    else if (event.key === "Delete") close(panel);
    else if (step && event.altKey && event.shiftKey)
      context.change(moveTab(context.layout(), panel, step));
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const maximize = (along?: Direction) =>
    context.change(toggleMaximizedGroup(context.layout(), group.id, along));
  /** When a press last opened it: a second one at once is that press's, not a maximise. */
  const openedAt = useRef(-Infinity);
  // A strip opens by a press anywhere on it but its buttons, at the tab pressed.
  const openStrip = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!folded || headingFolds || target.closest("button")) return;
    openedAt.current = event.timeStamp;
    const panel = panelAt(target) ?? group.active;
    context.change(openGroup(activate(context.layout(), panel), group.id));
  };
  // Only a group of the dock itself fills it, never one in a floating window; a section folds instead.
  const maximizable = !context.sections && !floating;
  const { headingFolds, toggleFold, onHeadingClick } = sectionFold(
    group,
    context,
    foldable,
    folded,
  );
  // The strip's empty part is a title bar: a double-click there maximises, as one on a tab does.
  const onHeaderDoubleClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!maximizable || folded || event.timeStamp - openedAt.current < 500) return;
    if (target.closest("button, input, [role=tab], [data-panel-actions], [data-dock-header]"))
      return;
    maximize(directionOf(event));
  };
  const onLabelDoubleClick = (event: MouseEvent) => {
    if (maximizable && !folded && event.timeStamp - openedAt.current >= 500)
      maximize(directionOf(event));
  };
  const actions = context.panels[group.active]?.actions;
  const { railed, bare } = headerRow(
    group,
    context,
    foldable,
    !!actions || activeHeader.occupied,
    maximized === "dock",
    folded,
  );
  // A rail folds its own group, a section its heading.
  const minimizable = !context.sections && !alone && railed === undefined;

  return (
    <Tabs
      className={css.group}
      data-dock-group={group.id}
      data-folded={flag(folded)}
      data-strip={thin}
      data-sections={flag(context.sections)}
      data-accordion={flag(accordion)}
      selectedKey={group.active}
      onSelectionChange={(key) => context.change(activate(context.layout(), String(key)))}
    >
      <div
        className={css.groupHeader}
        data-composed={flag(activeHeader.occupied && !folded)}
        data-railed={railed}
        data-bare={flag(bare)}
        data-folds={flag(headingFolds)}
        onKeyDownCapture={onKeyDown}
        onClick={onHeadingClick}
        // As it goes down: a tab keeps its clicks to itself.
        onClickCapture={openStrip}
        onDoubleClick={onHeaderDoubleClick}
      >
        <FoldButton
          group={group}
          context={context}
          shown={foldable || (context.sections && folded)}
          strip={folded}
        />
        {/* A railed group lists no tabs: the panel shown is named at its header's start. */}
        {railed === "" && (
          <span className={css.railedTitle} data-railed-title>
            {titleOf(context, group.active)}
          </span>
        )}
        <ContextMenu
          menu={(target) => {
            const panel = panelAt(target) ?? group.active;
            return <TabMenu panel={panel} group={group} context={context} />;
          }}
        >
          <TabList ref={strip} className={css.tabStrip} data-tab-strip aria-label="Panels">
            {group.panels.map((panel) => (
              <Tab
                key={panel}
                id={panel}
                className={css.dockTab}
                data-closable={(closable(context, panel) && !context.sections) || undefined}
                // The middle button closes a tab, chosen or not.
                onAuxClick={(event) => event.button === 1 && close(panel)}
              >
                <span
                  className={css.dockTabLabel}
                  data-panel={panel}
                  onPointerDown={(event) => startTabDrag(event, panel, context)}
                  onDoubleClick={headingFolds ? undefined : onLabelDoubleClick}
                  // The tab takes its own clicks: on a section's heading, the shown one's label folds too.
                  onClick={headingFolds && panel === group.active ? toggleFold : undefined}
                >
                  {titleOf(context, panel)}
                </span>
                {closable(context, panel) && !context.sections && (
                  // Pointer only: from the keyboard, Delete or the context menu close a tab.
                  <span
                    className={css.tabClose}
                    aria-hidden
                    onPointerDown={(event) => event.stopPropagation()}
                    // Not the second of two presses on a tab: the first chose it, and brought this under them.
                    onClick={(event) => event.detail < 2 && close(panel)}
                  >
                    {/* Drawn, not the × glyph: a glyph sits on the text's baseline, below the label's middle. */}
                    <Icon nodes={lucideNodes.x} size={12} />
                  </span>
                )}
              </Tab>
            ))}
          </TabList>
        </ContextMenu>
        {group.panels.map((panel) => (
          <DockHeaderHost
            key={panel}
            panel={panel}
            channel={context.ownOf(panel).header}
            elements={context.elements}
            active={panel === group.active}
          />
        ))}
        {actions && !folded && (
          <div className={css.panelActions} data-panel-actions={group.active}>
            {actions}
          </div>
        )}
        {overflowing && !folded && <AllTabs group={group} context={context} />}
        {minimizable && (
          <Button
            intent="ghost"
            size="xs"
            iconOnly
            className={css.minimizeButton}
            aria-label={`${folded ? "Open" : "Minimise"} group`}
            onPress={() => context.change(foldOrOpen(context.layout(), group.id, folded))}
          >
            {folded ? <OpenIcon /> : <MinimizeIcon />}
          </Button>
        )}
        {maximizable && thin !== "row" && (
          <MaximizeButton now={maximized} inRow={inRow} inColumn={inColumn} onPress={maximize} />
        )}
      </div>
      <div className={css.groupBody} inert={flag(folded)}>
        {group.panels.map((panel) => (
          <TabPanel
            key={panel}
            id={panel}
            className={css.panelBody}
            data-pauses={flag(context.panels[panel]?.whenHidden === "pause")}
            shouldForceMount
          >
            <ElementPlace
              element={context.ownOf(panel).element}
              elements={context.elements}
              // The tab panel scrolls, as it is what the keyboard focuses.
              scrolls
            />
          </TabPanel>
        ))}
      </div>
    </Tabs>
  );
}

/** The page's `rem`, in pixels. */
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/** Moves the line after child `index` of a split by the pixels, from the layout as it is now. */
const lineMover =
  (context: Context, split: Split, index: number, box: RefObject<HTMLElement | null>) =>
  (pixels: number, proportional = false) => {
    const length =
      (split.direction === "row" ? box.current?.clientWidth : box.current?.clientHeight) ?? 0;
    context.change(
      resizeSplit(context.layout(), split.id, index, pixels, length, { proportional, rem: rem() }),
    );
  };

/**
 * The line between two children of a split: drag it, or focus it and use the
 * arrows. A fixed child grows and shrinks by the pixels; shared ones trade.
 * Dragged with Shift, the panels nested in them keep their proportions.
 */
function Gutter({
  split,
  index,
  context,
  box,
  style,
}: {
  split: Split;
  index: number;
  context: Context;
  box: RefObject<HTMLDivElement | null>;
  /** Where it is in the split's grid. */
  style: CSSProperties;
}) {
  const across = split.direction === "row";
  const resize = lineMover(context, split, index, box);
  const { moveProps } = useMove({
    onMove({ deltaX, deltaY, pointerType, shiftKey }) {
      if (pointerType !== "keyboard") resize(across ? deltaX : deltaY, shiftKey);
    },
  });
  const child = split.children[index]!;
  const share = Math.round((split.sizes[index] ?? 0) * 100);
  const said =
    child.basis === undefined
      ? `${share}%`
      : typeof child.basis === "number"
        ? `${Math.round(child.basis)} pixels`
        : child.basis;
  return (
    <div
      {...moveProps}
      className={css.gutter}
      style={style}
      role="separator"
      tabIndex={0}
      aria-orientation={across ? "vertical" : "horizontal"}
      aria-valuenow={child.basis === undefined ? share : parseFloat(String(child.basis))}
      aria-valuetext={said}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 64 : 16;
        const grow = across ? "ArrowRight" : "ArrowDown";
        const shrink = across ? "ArrowLeft" : "ArrowUp";
        if (event.key === grow) resize(step);
        else if (event.key === shrink) resize(-step);
        else return;
        event.preventDefault();
      }}
    />
  );
}

/** Where a shared line meets the line between two of the splits that share it: both move, by pointer. */
function Crossing({
  split,
  index,
  line,
  ...rest
}: {
  split: Split;
  /** The child of `split` it is after, and the part of that child the shared line is after. */
  index: number;
  line: number;
  context: Context;
  box: RefObject<HTMLDivElement | null>;
  style: CSSProperties;
}) {
  const { context, box, style } = rest;
  const inner = split.children[index] as Split;
  const along = lineMover(context, split, index, box);
  // The split's box is as long that way as those in it.
  const over = lineMover(context, inner, line, box);
  const row = split.direction === "row";
  const { moveProps } = useMove({
    onMove({ deltaX, deltaY, pointerType }) {
      if (pointerType === "keyboard") return;
      along(row ? deltaX : deltaY);
      over(row ? deltaY : deltaX);
    },
  });
  return <div {...moveProps} className={css.crossing} style={style} aria-hidden data-crossing />;
}

/** Whether a group is somewhere in `node`. */
const holds = (node: DockNode, group: string): boolean => pathTo(node, group).length > 0;

/** What a node's area and its split say of it. */
interface Placed {
  context: Context;
  /** What each node of its area is given. */
  rooms: Rooms;
  /** The area's maximised group, and how far. */
  maximized?: Maximized;
  floating?: boolean;
  /** Where it is in its split's grid. */
  style?: CSSProperties;
  /** In a strip: the direction it is thin along. */
  strip?: Direction;
  /** A split on its parent's lines. */
  shares?: boolean;
  /** Whether it is its area's whole. */
  whole?: boolean;
  foldable?: boolean;
  accordion?: boolean;
  /** Whether a row, or a column, is round it. */
  inRow?: boolean;
  inColumn?: boolean;
}

/** A split: a grid of its own, its children on it with the lines between them. */
function SplitView({
  split,
  context,
  rooms,
  style,
  strip,
  shares,
  ...area
}: Placed & { split: Split }) {
  const box = useRef<HTMLDivElement>(null);
  const column = split.direction === "column";
  const accordion = context.sections && column && !strip;
  // Squeezed into a strip, its parts share the strip's length, whichever way it lays them when open.
  const laid: Direction = strip ? (strip === "row" ? "column" : "row") : split.direction;
  const linked = strip || accordion ? [] : sharingLines(split, rooms);
  const main = () => {
    if (strip) return squeezedTracksOf(split, css.dockTracks);
    return accordion ? partTracksOf(split, rooms) : tracksOf(split, rooms, css.dockTracks);
  };
  const grid = gridOf(
    laid,
    shares ? "subgrid" : main().join(" "),
    linked[0] ? tracksOf(linked[0], rooms, css.dockTracks).join(" ") : "minmax(0px, 1fr)",
  );
  const gone = rooms.get(split.id) === "none";
  const isLinked = (child: DockNode | undefined) => linked.includes(child as Split);
  return (
    <div
      ref={box}
      className={css.splitView}
      data-collapsed={flag(gone)}
      data-linked={flag(linked.length > 0)}
      inert={flag(gone)}
      style={{ ...grid.template, ...style }}
    >
      {split.children.map((child, i) => {
        // An accordion's parts are sized by their content: no line to resize them by.
        const line =
          strip || accordion || rooms.get(split.children[i + 1]?.id ?? "") === "none"
            ? undefined
            : movedBy(split, rooms, i);
        return (
          <Fragment key={child.id}>
            <NodeView
              node={child}
              context={context}
              rooms={rooms}
              {...area}
              whole={false}
              inRow={area.inRow || !column}
              inColumn={area.inColumn || column}
              style={grid.child(i)}
              strip={strip ?? (rooms.get(child.id) === "strip" ? split.direction : undefined)}
              shares={isLinked(child)}
              foldable={context.foldable && column}
              accordion={accordion}
            />
            {line !== undefined && (
              <Gutter split={split} index={line} context={context} box={box} style={grid.gap(i)} />
            )}
            {isLinked(child) &&
              isLinked(split.children[i + 1]) &&
              linked[0]!.children
                .slice(1)
                .map((part, at) => (
                  <Crossing
                    key={part.id}
                    split={split}
                    index={i}
                    line={at}
                    context={context}
                    box={box}
                    style={grid.crossing(i, at)}
                  />
                ))}
          </Fragment>
        );
      })}
    </div>
  );
}

function NodeView({ node, shares, style, ...placed }: Placed & { node: DockNode }) {
  if (node.kind === "split")
    return <SplitView split={node} shares={shares} style={style} {...placed} />;
  const { context, rooms, maximized, strip } = placed;
  const gone = rooms.get(node.id) === "none";
  const extent = maximized?.maximized === node.id ? (maximized.maximizedIn ?? "dock") : undefined;
  return (
    <div className={css.pane} data-collapsed={flag(gone)} inert={flag(gone)} style={style}>
      <GroupView
        group={node}
        context={context}
        floating={placed.floating}
        // Filling the dock, it has no fold: it is as it was once restored.
        foldable={context.sections && placed.foldable && extent !== "dock"}
        accordion={placed.accordion && extent !== "dock"}
        maximized={extent}
        strip={strip}
        alone={placed.whole}
        inRow={placed.inRow}
        inColumn={placed.inColumn}
      />
    </div>
  );
}

/** The drop zone and the dragged tab's label: alone in re-rendering as the pointer moves. */
function DragOverlay({ context }: { context: Context }) {
  const drag = useStore(context.drag);
  if (!drag) return null;
  const rect = drag.target?.rect;
  return (
    <>
      {rect && (
        <div
          className={css.dropZone}
          data-edge={drag.target?.kind === "edge" || undefined}
          style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
        />
      )}
      <div className={css.dragGhost} style={{ left: drag.x + 12, top: drag.y + 12 }}>
        {titleOf(context, drag.panel)}
      </div>
    </>
  );
}

/** A window's title: its first group's panel, and how many groups more. */
function windowTitle(context: Context, root: DockNode) {
  const groups = groupsOf({ root, floating: [] });
  const first = titleOf(context, groups[0]!.active);
  return groups.length > 1 ? `${first} +${groups.length - 1}` : first;
}

/** A panel's button in its region's rail. */
const RailButton = memo(function RailButton({
  id,
  expanded,
  sidebar,
  context,
}: {
  id: string;
  expanded: boolean;
  sidebar: DockSidebar;
  context: Context;
}) {
  const { title, icon } = context.panels[id]!;
  const toggle = () => context.change(toggleSidebarPanel(context.layout(), sidebar, id));
  const name = `${expanded ? "Collapse" : "Show"} ${title}`;
  if (!icon)
    return (
      <Button
        intent="ghost"
        size="xs"
        className={css.panelRailButton}
        aria-label={name}
        aria-expanded={expanded}
        onPress={toggle}
      >
        {title}
      </Button>
    );
  // An icon is the rail's item, its title a tooltip; the panel shown is the item filled.
  return (
    <IconRailItem
      label={name}
      tooltip={title}
      icon={icon}
      className={css.panelRailIcon}
      expanded={expanded}
      onPress={toggle}
    />
  );
});

/** A region's rail stays reachable even when every panel in it has been closed. */
function SidebarRail({
  sidebar,
  layout,
  context,
}: {
  sidebar: DockSidebar;
  layout: Layout;
  context: Context;
}) {
  // A panel another sidebar declares keeps its entry there alone, wherever it is dropped.
  const elsewhere = (id: string) =>
    !sidebar.panels.includes(id) &&
    context.sidebars.some((other) => other !== sidebar && other.panels.includes(id));
  const panels = sidebarPanels(layout, sidebar).filter(
    (id) => context.panels[id] && !elsewhere(id),
  );
  if (!panels.length && !sidebar.railEnd) return null;
  const side = sidebar.side ?? "left";
  const atEnd = (id: string) => sidebar.endPanels?.includes(id) ?? false;
  const button = (id: string) => (
    <RailButton
      key={id}
      id={id}
      expanded={sidebarPanelIsOpen(layout, sidebar, id)}
      sidebar={sidebar}
      context={context}
    />
  );
  const last = (sidebar.endPanels ?? []).filter((id) => panels.includes(id));
  return (
    <IconRail
      className={css.panelRail}
      aria-label={sidebar.label ?? "Side panels"}
      side={side}
      data-sidebar={sidebar.id}
      data-side={side}
    >
      {panels.filter((id) => !atEnd(id)).map(button)}
      {(last.length > 0 || sidebar.railEnd) && <IconRailSpacer />}
      {last.map(button)}
      {sidebar.railEnd}
    </IconRail>
  );
}

const noSidebars: readonly DockSidebar[] = [];

/** What a dock's parts share (see `Context`): the same object until its panels or its kind are others. */
function useDockContext({
  layout,
  onLayoutChange,
  panels,
  sidebars = noSidebars,
  foldable = false,
  variant,
  onPanelError,
  onOpenApart,
  owns,
}: DockViewProps & { owns: PanelOwns }): Context {
  const root = useRef<HTMLDivElement>(null);
  const reportTo = useRef(onPanelError);
  reportTo.current = onPanelError;
  const reportPanel = useRef<PanelError>((...error) => reportTo.current?.(...error)).current;
  const apartTo = useRef(onOpenApart);
  apartTo.current = onOpenApart;
  const toApart = useRef((panel: string) => apartTo.current?.(panel)).current;
  const openApart = onOpenApart ? toApart : undefined;
  const current = useRef(layout);
  current.current = layout;
  const drag = useRef(createStore<Drag | null>(null)).current;
  const changeTo = useRef(onLayoutChange);
  changeTo.current = onLayoutChange;
  const sections = variant === "sections";
  return useMemo<Context>(
    () => ({
      layout: () => current.current,
      change(next) {
        // Several changes may come before the next render: each builds on the last.
        current.current = next;
        changeTo.current(next);
      },
      panels,
      sidebars,
      foldable,
      sections,
      drag,
      root,
      elements: owns.elements,
      ownOf: owns.ownOf,
      onPanelError: reportPanel,
      openApart,
    }),
    [panels, sidebars, foldable, sections, drag, owns, reportPanel, openApart],
  );
}

/** F6 steps to the dock's next group, Shift+F6 to the one before. */
/** Whether an event happened in the dock's own elements, not in one a panel drew on the page elsewhere. */
const ownEvent = (event: SyntheticEvent) => event.currentTarget.contains(event.target as Node);

function stepGroups(event: KeyboardEvent, { root, layout }: Context) {
  // A dock inside one of this one's panels steps among its own groups first.
  if (event.key !== "F6" || event.defaultPrevented) return;
  const from = (document.activeElement as Element | null)?.closest<HTMLElement>(
    "[data-dock-group]",
  );
  // Only groups in sight: not in a collapsed sidebar, nor behind a maximised one.
  const ids = groupsOf(layout())
    .map((group) => group.id)
    .filter(
      (id) => !!root.current?.querySelector<HTMLElement>(`[data-dock-group="${id}"]`)?.offsetParent,
    );
  const at = from ? ids.indexOf(from.dataset.dockGroup!) : -1;
  const step = event.shiftKey ? -1 : 1;
  const to = at < 0 ? ids[0] : ids[(at + step + ids.length) % ids.length];
  if (!to) return;
  event.preventDefault();
  focusGroup(root.current, to);
}

/**
 * The windows in an order of their own, whichever is in front (their `zIndex` says): one raised
 * stays where it is on the page, where a move would take its focus and its scrolling.
 */
const inPageOrder = (windows: readonly FloatingDock[]) =>
  [...windows].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

/**
 * The dock: panels in tab groups, groups in resizable splits, and whole docks
 * floating in windows. Drag a tab onto a group's centre to join its tabs,
 * onto a group's edge to split beside it, along an area's edge to dock the
 * whole length of it, or onto nothing to float it. From the keyboard: F6
 * steps between groups, Shift+F10 opens a tab's menu, Delete closes a tab,
 * Alt+Shift+arrows move it.
 */
export function DockView(props: DockViewProps) {
  const { layout, panels } = props;
  const [owns] = useState(createOwns);
  return (
    <DockFrame
      {...props}
      owns={owns}
      contents={(onError) => (
        <PanelContents layout={layout} panels={panels} owns={owns} onError={onError} />
      )}
    />
  );
}

/** The dock round its panels: its rails, groups and windows, with a place for each panel's element. */
export function DockFrame({
  contents,
  ...props
}: DockViewProps & {
  owns: PanelOwns;
  /** What draws the panels, in their elements, told where an error of theirs goes. */
  contents: (onError: PanelError) => ReactNode;
}) {
  const { layout } = props;
  const context = useDockContext(props);
  const { root, sidebars, elements } = context;
  const setRoot = useCallback(
    (element: HTMLDivElement | null) => {
      root.current = element;
      elements.attach(element);
    },
    [root, elements],
  );
  const area = () => {
    const box = root.current?.getBoundingClientRect();
    return { x: 0, y: 0, width: box?.width ?? 0, height: box?.height ?? 0 };
  };
  // The rails stay beside a group maximised in its row or column alone.
  const alone =
    !!layout.maximized &&
    !layout.maximizedIn &&
    !!layout.root &&
    holds(layout.root, layout.maximized);
  const collapsed = !alone && layout.root?.collapsed;

  return (
    <div
      ref={setRoot}
      className={css.dock}
      data-dock
      data-dock-area={mainArea}
      // React brings these from what a panel draws elsewhere too (a dialog on the page's top):
      // the dock hears only what happens in it.
      onKeyDown={(event) => ownEvent(event) && stepGroups(event, context)}
      onPointerDownCapture={(event) => {
        if (!ownEvent(event)) return;
        // A press in a window's panel: the dock draws it (`PanelContents`), the window hears nothing.
        const pressed = floatingAt(context, event.target as Element);
        if (pressed && layout.floating.at(-1)?.id !== pressed)
          context.change(raiseFloating(context.layout(), pressed));
      }}
      onFocusCapture={(event) => {
        if (!ownEvent(event)) return;
        const group = (event.target as Element).closest<HTMLElement>("[data-dock-group]");
        if (group) lastGroup = group.dataset.dockGroup;
      }}
    >
      {!alone &&
        sidebars
          .filter((sidebar) => sidebar.side !== "right")
          .map((sidebar) => (
            <SidebarRail key={sidebar.id} sidebar={sidebar} layout={layout} context={context} />
          ))}
      {layout.root && (
        <div
          className={css.dockRoot}
          data-sections={flag(context.sections)}
          data-collapsed={flag(collapsed)}
          inert={flag(collapsed)}
        >
          <NodeView
            node={layout.root}
            context={context}
            rooms={roomsOf(layout.root, layout)}
            maximized={layout}
            whole
          />
        </div>
      )}
      {!alone &&
        sidebars
          .filter((sidebar) => sidebar.side === "right")
          .map((sidebar) => (
            <SidebarRail key={sidebar.id} sidebar={sidebar} layout={layout} context={context} />
          ))}
      {inPageOrder(layout.floating).map((floating) => (
        <Window
          key={floating.id}
          title={windowTitle(context, floating.root)}
          rect={floating}
          area={area}
          others={() => context.layout().floating.filter((f) => f.id !== floating.id)}
          zIndex={10 + layout.floating.indexOf(floating)}
          onRectChange={(rect) =>
            context.change(placeFloating(context.layout(), floating.id, rect))
          }
          onFocus={() => {
            if (layout.floating.at(-1) !== floating)
              context.change(raiseFloating(context.layout(), floating.id));
          }}
          onClose={() => context.change(closeFloating(context.layout(), floating.id))}
        >
          <div className={css.area} data-dock-area={floating.id}>
            <NodeView
              node={floating.root}
              context={context}
              rooms={roomsOf(floating.root)}
              floating
              whole
            />
          </div>
        </Window>
      ))}
      <DragOverlay context={context} />
      {/* After the groups: a panel's own effects find its element in place. */}
      {contents(context.onPanelError)}
    </div>
  );
}

/** The group that last had focus: a command run from the palette acts on it. */
let lastGroup: string | undefined;

/**
 * The panel commands such as "close tab" act on: the active one of the
 * group with focus, or of the one that had it last.
 */
export function focusedPanel(layout: Layout): string | undefined {
  const groups = groupsOf(layout);
  return (groups.find((g) => g.id === lastGroup) ?? groups[0])?.active;
}
