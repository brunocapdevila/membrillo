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
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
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
  panelsOf,
  placeFloating,
  raiseFloating,
  removePanel,
  resizeSplit,
  takesNoRoom,
  toggleFoldedGroup,
  toggleMaximizedGroup,
  type DockNode,
  type FloatingDock,
  type Layout,
  type Side,
  type Split,
  type TabGroup,
  type Zone,
} from "./dock.ts";
import { createPanelElements, panelElement, type PanelElements } from "./panel-elements.ts";
import { createDockHeaderChannel, DockHeaderHost, DockHeaderScope } from "./dock-header.tsx";
import {
  sidebarPanelIsOpen,
  sidebarPanels,
  toggleSidebarPanel,
  type DockSidebar,
} from "./dock-sidebar.ts";
import { createStore, useStore, type Store } from "./store.ts";
import { MaximizeIcon, RestoreIcon } from "./icons.tsx";
import { type PanelError, PanelBoundary } from "./panel-boundary.tsx";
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
}

export interface DockViewProps {
  layout: Layout;
  onLayoutChange: (layout: Layout) => void;
  panels: Record<string, PanelSpec>;
  /** Explicit sidebar regions and their persistent panel rails. */
  sidebars?: readonly DockSidebar[];
  /**
   * Groups stacked in a column fold to their header, by a button in it
   * (`TabGroup.folded`): an asset's own panels inside its tab, say. Off by default.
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
interface Context {
  layout: () => Layout;
  change: (layout: Layout) => void;
  panels: Record<string, PanelSpec>;
  sidebars: readonly DockSidebar[];
  foldable: boolean;
  sections: boolean;
  drag: Store<Drag | null>;
  root: RefObject<HTMLDivElement | null>;
  /** The panels' own elements, moved to the groups that show them. */
  elements: PanelElements;
  /** What is a panel's own, the same wherever it is shown, until it is closed. */
  ownOf: (panel: string) => PanelOwn;
  /** Lets go of what was the own of panels the layout no longer holds. */
  keepOnly: (panels: readonly string[]) => void;
  /** The app's `onPanelError`, the same function every render: a panel is not drawn again for it. */
  onPanelError: PanelError;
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

/** A panel's content, memoised: layout changes around it do not re-render it. */
const PanelContent = memo(function PanelContent({
  id,
  spec,
  onError,
}: {
  id: string;
  spec: PanelSpec;
  onError: PanelError;
}) {
  return (
    <PanelBoundary panel={id} title={spec.title} onError={onError}>
      <PanelRender spec={spec} />
    </PanelBoundary>
  );
});

/** Where a panel is shown: its element is put here, and taken to its next place when this goes. */
function PanelPlace({ element, elements }: { element?: HTMLElement; elements: PanelElements }) {
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // The tab panel scrolls, as it is what the keyboard focuses.
    if (element && place.current)
      return elements.show(element, place.current, place.current.parentElement);
  }, [element, elements]);
  return <div ref={place} style={{ display: "contents" }} />;
}

/** Every panel the layout holds, each drawn once in its own element (see `panel-elements.ts`). */
function PanelContents({ layout, context }: { layout: Layout; context: Context }) {
  const { panels, ownOf, keepOnly, onPanelError } = context;
  useEffect(() => keepOnly(panelsOf(layout)), [layout, keepOnly]);
  return panelsOf(layout).map((panel) => {
    const spec = panels[panel];
    const { element, header } = ownOf(panel);
    if (!spec || !element) return null;
    return createPortal(
      <DockHeaderScope.Provider value={header}>
        <PanelContent id={panel} spec={spec} onError={onPanelError} />
      </DockHeaderScope.Provider>,
      element,
      panel,
    );
  });
}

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
      {area === mainArea && (
        <MenuItem id="maximize">
          {layout.maximized === group.id ? "Restore group" : "Maximise group"}
        </MenuItem>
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
}: {
  group: TabGroup;
  context: Context;
  shown: boolean;
}) {
  if (!shown) return null;
  const title = titleOf(context, group.active);
  return (
    <Button
      intent="ghost"
      size="xs"
      iconOnly
      className={css.foldButton}
      aria-label={`${group.folded ? "Unfold" : "Fold"} ${title}`}
      aria-expanded={!group.folded}
      data-fold={group.id}
      onPress={() => context.change(toggleFoldedGroup(context.layout(), group.id))}
    >
      <Icon nodes={lucideNodes[group.folded ? "chevron-right" : "chevron-down"]} size={12} />
    </Button>
  );
}

/**
 * A section that folds is a heading to click, anywhere but its own buttons; Enter or
 * Space on its tab does the same (its fold button is the toggle's name and state).
 */
function sectionFold(group: TabGroup, context: Context, foldable: boolean) {
  const headingFolds = context.sections && foldable;
  const toggleFold = () => context.change(toggleFoldedGroup(context.layout(), group.id));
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
 * nothing in its header has no row either (`bare`).
 */
function headerRow(
  group: TabGroup,
  context: Context,
  foldable: boolean,
  filled: boolean,
  maximized: boolean,
) {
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
  maximized?: boolean;
  /** Whether it is in a floating window. */
  floating?: boolean;
  /** Whether its header has a fold (a group in a column of a foldable dock). */
  foldable?: boolean;
  /** Whether it is a part of a `sections` dock's column, as tall as its content. */
  accordion?: boolean;
}

/** Whether two groups show the same: all but its size, which is its split's to draw. */
const sameShown = (a: TabGroup, b: TabGroup) =>
  a.id === b.id &&
  a.active === b.active &&
  !!a.folded === !!b.folded &&
  a.panels.length === b.panels.length &&
  a.panels.every((panel, i) => panel === b.panels[i]);

const GroupView = memo(
  DrawnGroup,
  ({ group: a, ...before }, { group: b, ...after }) =>
    sameShown(a, b) &&
    before.context === after.context &&
    !!before.maximized === !!after.maximized &&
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
  maximized = false,
  floating = false,
  foldable = false,
  accordion = false,
}: GroupViewProps) {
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
    if (headingFolds && panel === group.active && (event.key === "Enter" || event.key === " "))
      toggleFold();
    else if (event.key === "Delete") close(panel);
    else if (step && event.altKey && event.shiftKey)
      context.change(moveTab(context.layout(), panel, step));
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const maximize = () => context.change(toggleMaximizedGroup(context.layout(), group.id));
  // Only a group of the dock itself fills it, never one in a floating window; a section folds instead.
  const maximizable = !context.sections && !floating;
  const { headingFolds, toggleFold, onHeadingClick } = sectionFold(group, context, foldable);
  // The strip's empty part is a title bar: a double-click there maximises, as one on a tab does.
  const onHeaderDoubleClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!maximizable || headingFolds) return;
    if (target.closest("button, input, [role=tab], [data-panel-actions], [data-dock-header]"))
      return;
    maximize();
  };
  const actions = context.panels[group.active]?.actions;
  const { railed, bare } = headerRow(
    group,
    context,
    foldable,
    !!actions || activeHeader.occupied,
    maximized,
  );

  return (
    <Tabs
      className={css.group}
      data-dock-group={group.id}
      data-folded={flag(group.folded)}
      data-sections={flag(context.sections)}
      data-accordion={flag(accordion)}
      selectedKey={group.active}
      onSelectionChange={(key) => context.change(activate(context.layout(), String(key)))}
    >
      <div
        className={css.groupHeader}
        data-composed={activeHeader.occupied || undefined}
        data-railed={railed}
        data-bare={flag(bare)}
        data-folds={flag(headingFolds)}
        onKeyDownCapture={onKeyDown}
        onClick={onHeadingClick}
        onDoubleClick={onHeaderDoubleClick}
      >
        <FoldButton group={group} context={context} shown={foldable} />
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
              >
                <span
                  className={css.dockTabLabel}
                  data-panel={panel}
                  onPointerDown={(event) => startTabDrag(event, panel, context)}
                  onDoubleClick={headingFolds ? undefined : maximize}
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
                    onClick={() => close(panel)}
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
        {actions && (
          <div className={css.panelActions} data-panel-actions={group.active}>
            {actions}
          </div>
        )}
        {overflowing && <AllTabs group={group} context={context} />}
        {maximizable && (
          <Button
            intent="ghost"
            size="xs"
            iconOnly
            className={css.maximizeButton}
            data-maximized={flag(maximized)}
            aria-label={maximized ? "Restore group" : "Maximise group"}
            onPress={maximize}
          >
            {maximized ? <RestoreIcon /> : <MaximizeIcon />}
          </Button>
        )}
      </div>
      <div className={css.groupBody} inert={flag(group.folded)}>
        {group.panels.map((panel) => (
          <TabPanel key={panel} id={panel} className={css.panelBody} shouldForceMount>
            <PanelPlace element={context.ownOf(panel).element} elements={context.elements} />
          </TabPanel>
        ))}
      </div>
    </Tabs>
  );
}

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
}: {
  split: Split;
  index: number;
  context: Context;
  box: RefObject<HTMLDivElement | null>;
}) {
  const across = split.direction === "row";
  const resize = (pixels: number, proportional = false) => {
    const length = (across ? box.current?.clientWidth : box.current?.clientHeight) ?? 0;
    context.change(
      resizeSplit(context.layout(), split.id, index, pixels, length, { proportional }),
    );
  };
  const { moveProps } = useMove({
    onMove({ deltaX, deltaY, pointerType, shiftKey }) {
      if (pointerType !== "keyboard") resize(across ? deltaX : deltaY, shiftKey);
    },
  });
  const child = split.children[index]!;
  const share = Math.round((split.sizes[index] ?? 0) * 100);
  return (
    <div
      {...moveProps}
      className={css.gutter}
      role="separator"
      tabIndex={0}
      aria-orientation={across ? "vertical" : "horizontal"}
      aria-valuenow={child.basis ?? share}
      aria-valuetext={child.basis !== undefined ? `${Math.round(child.basis)} pixels` : `${share}%`}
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

/** Whether a group is somewhere in `node`. */
const holds = (node: DockNode, group: string): boolean =>
  node.kind === "tabs" ? node.id === group : node.children.some((child) => holds(child, group));

const folded = (node: DockNode) => node.kind === "tabs" && !!node.folded;

/**
 * The child a line before child `i` resizes with it, if one goes there: a collapsed child takes
 * its line with it (the one before it, or after the first), and a folded one both of its own
 * (its header does not resize), one line joining the open children on either side.
 */
const gutterBefore = (split: Split, i: number): number | undefined => {
  const child = split.children[i]!;
  if (child.collapsed || folded(child)) return undefined;
  const before = split.children.findLastIndex((other, j) => j < i && !folded(other));
  if (before < 0 || (before === 0 && split.children[0]!.collapsed)) return undefined;
  return before;
};

/** A child's flex: a folded one its header, a fixed one its pixels until the split is too small. */
const flexOf = (child: DockNode, share: number) => {
  if (takesNoRoom(child)) return "0 0 auto";
  return child.basis !== undefined ? `0 1 ${child.basis}px` : `${share} 1 0`;
};

/**
 * In a column of a `sections` dock (an accordion), a part is as tall as its
 * content, from the top, the room left below the last; parts that do not fit
 * shrink and scroll. A split among them takes the room left.
 */
const accordionFlexOf = (child: DockNode) => {
  if (takesNoRoom(child)) return "0 0 auto";
  return child.kind === "tabs" ? "0 1 auto" : "1 1 0";
};

function SplitView({
  split,
  context,
  floating,
  maximized,
}: {
  split: Split;
  context: Context;
  floating?: boolean;
  maximized?: string;
}) {
  // The child that fills it: the others stay mounted, out of sight, as a collapsed one does.
  const filling = maximized && split.children.find((child) => holds(child, maximized));
  const box = useRef<HTMLDivElement>(null);
  // Flexbox fills only part of the space when the grow factors sum below 1:
  // the shared children's shares are scaled to sum to 1 among themselves.
  const shared = split.children.reduce(
    (sum, child, i) =>
      sum + (!takesNoRoom(child) && child.basis === undefined ? split.sizes[i]! : 0),
    0,
  );
  const foldable = context.foldable && split.direction === "column";
  const accordion = context.sections && split.direction === "column";
  const flex = (child: DockNode, i: number) => {
    if (child === filling) return "1 1 0";
    return accordion ? accordionFlexOf(child) : flexOf(child, split.sizes[i]! / (shared || 1));
  };
  return (
    <div ref={box} className={css.splitView} style={{ flexDirection: split.direction }}>
      {split.children.map((child, i) => {
        // An accordion's parts are sized by their content: no line to resize them by.
        const line = accordion || filling ? undefined : gutterBefore(split, i);
        const hidden = filling ? child !== filling : child.collapsed;
        return (
          <Fragment key={child.id}>
            {line !== undefined && (
              <Gutter split={split} index={line} context={context} box={box} />
            )}
            <div
              className={css.pane}
              data-collapsed={flag(hidden)}
              inert={flag(hidden)}
              style={{ flex: flex(child, i) }}
            >
              <NodeView
                node={child}
                context={context}
                floating={floating}
                foldable={foldable}
                accordion={accordion}
                maximized={maximized}
              />
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

function NodeView({
  node,
  context,
  floating,
  foldable,
  accordion,
  maximized,
}: {
  node: DockNode;
  context: Context;
  floating?: boolean;
  foldable?: boolean;
  accordion?: boolean;
  /** The group filling the dock, if one does. */
  maximized?: string;
}) {
  const whole = node.id === maximized;
  return node.kind === "tabs" ? (
    <GroupView
      // Filling the dock, it is open and has no fold: it is as it was once restored.
      group={whole && node.folded ? { ...node, folded: false } : node}
      context={context}
      floating={floating}
      foldable={foldable && !whole}
      accordion={accordion && !whole}
      maximized={whole}
    />
  ) : (
    <SplitView split={node} context={context} floating={floating} maximized={maximized} />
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

/** A panel's element, and its composed header's. */
interface PanelOwn {
  element: HTMLElement | undefined;
  header: ReturnType<typeof createDockHeaderChannel>;
}

/** What a dock keeps of each of its panels. */
function createOwn(): Pick<Context, "elements" | "ownOf" | "keepOnly"> {
  const elements = createPanelElements();
  const owns = new Map<string, PanelOwn>();
  return {
    elements,
    ownOf(panel) {
      let own = owns.get(panel);
      if (!own) {
        own = { element: panelElement(), header: createDockHeaderChannel(panelElement()) };
        owns.set(panel, own);
      }
      return own;
    },
    keepOnly(panels) {
      for (const [panel, { element, header }] of owns) {
        if (panels.includes(panel)) continue;
        owns.delete(panel);
        for (const gone of [element, header.state.get().host]) if (gone) elements.forget(gone);
      }
    },
  };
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
}: DockViewProps): Context {
  const root = useRef<HTMLDivElement>(null);
  const reportTo = useRef(onPanelError);
  reportTo.current = onPanelError;
  const reportPanel = useRef<PanelError>((...error) => reportTo.current?.(...error)).current;
  const current = useRef(layout);
  current.current = layout;
  const drag = useRef(createStore<Drag | null>(null)).current;
  const [own] = useState(createOwn);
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
      ...own,
      onPanelError: reportPanel,
    }),
    [panels, sidebars, foldable, sections, drag, own, reportPanel],
  );
}

/** F6 steps to the dock's next group, Shift+F6 to the one before. */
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
  const maximized =
    layout.maximized && layout.root && holds(layout.root, layout.maximized)
      ? layout.maximized
      : undefined;
  const collapsed = !maximized && layout.root?.collapsed;

  return (
    <div
      ref={setRoot}
      className={css.dock}
      data-dock
      data-dock-area={mainArea}
      onKeyDown={(event) => stepGroups(event, context)}
      onPointerDownCapture={(event) => {
        // A press in a window's panel: the dock draws it (`PanelContents`), the window hears nothing.
        const pressed = floatingAt(context, event.target as Element);
        if (pressed && layout.floating.at(-1)?.id !== pressed)
          context.change(raiseFloating(context.layout(), pressed));
      }}
      onFocusCapture={(event) => {
        const group = (event.target as Element).closest<HTMLElement>("[data-dock-group]");
        if (group) lastGroup = group.dataset.dockGroup;
      }}
    >
      {!maximized &&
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
          <NodeView node={layout.root} context={context} maximized={maximized} />
        </div>
      )}
      {!maximized &&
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
            <NodeView node={floating.root} context={context} floating />
          </div>
        </Window>
      ))}
      <DragOverlay context={context} />
      {/* After the groups: a panel's own effects find its element in place. */}
      <PanelContents layout={layout} context={context} />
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
