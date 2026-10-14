import { Fragment, memo, useRef, type ReactNode, type RefObject } from "react";
import { useMove } from "react-aria";
import { Tab, TabList, TabPanel, Tabs } from "react-aria-components";
import {
  activate,
  floatPanel,
  movePanel,
  placeFloating,
  raiseFloating,
  removePanel,
  resizeSplit,
  type DockNode,
  type Layout,
  type Split,
  type TabGroup,
  type Zone,
} from "./dock.ts";
import { createStore, useStore, type Store } from "./store.ts";
import { Window } from "./window.tsx";
import * as css from "./workbench.css.ts";
import type { Rect } from "./windows.ts";

export interface PanelSpec {
  title: string;
  render: () => ReactNode;
  /** Whether its tab shows a close button; true by default. */
  closable?: boolean;
}

export interface DockViewProps {
  layout: Layout;
  onLayoutChange: (layout: Layout) => void;
  panels: Record<string, PanelSpec>;
}

/** A tab being dragged: where it is, and where it would land. */
interface Drag {
  panel: string;
  x: number;
  y: number;
  target: { group: string; zone: Zone; index?: number; rect: Rect } | null;
}

interface Context {
  layout: () => Layout;
  change: (layout: Layout) => void;
  panels: Record<string, PanelSpec>;
  drag: Store<Drag | null>;
  root: RefObject<HTMLDivElement | null>;
}

/** Which part of a group a point is over: an edge within its outer quarter, else the centre. */
function zoneAt(box: DOMRect, x: number, y: number): Zone {
  const fx = (x - box.left) / box.width;
  const fy = (y - box.top) / box.height;
  const edges: [Zone, number][] = [
    ["left", fx],
    ["right", 1 - fx],
    ["top", fy],
    ["bottom", 1 - fy],
  ];
  const [zone, distance] = edges.reduce((near, edge) => (edge[1] < near[1] ? edge : near));
  return distance < 0.25 ? zone : "center";
}

/** The part of a group a zone covers, relative to the dock. */
function zoneRect(box: DOMRect, root: DOMRect, zone: Zone): Rect {
  const x = box.left - root.left;
  const y = box.top - root.top;
  const { width, height } = box;
  switch (zone) {
    case "left":
      return { x, y, width: width / 2, height };
    case "right":
      return { x: x + width / 2, y, width: width / 2, height };
    case "top":
      return { x, y, width, height: height / 2 };
    case "bottom":
      return { x, y: y + height / 2, width, height: height / 2 };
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

/** Starts a tab drag once the pointer has moved a few pixels; drops it on release. */
function startTabDrag(event: React.PointerEvent, panel: string, context: Context) {
  if (event.button !== 0) return;
  const origin = { x: event.clientX, y: event.clientY };
  let dragging = false;
  const move = (e: PointerEvent) => {
    if (!dragging && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 5) return;
    dragging = true;
    const root = context.root.current!;
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const groupElement = over?.closest<HTMLElement>("[data-dock-group]");
    let target: Drag["target"] = null;
    if (groupElement && root.contains(groupElement)) {
      const box = groupElement.getBoundingClientRect();
      const strip = over?.closest("[data-tab-strip]");
      const floating = groupElement.dataset.floating !== undefined;
      const zone = strip || floating ? "center" : zoneAt(box, e.clientX, e.clientY);
      target = {
        group: groupElement.dataset.dockGroup!,
        zone,
        index: strip ? indexAt(strip, e.clientX) : undefined,
        rect: zoneRect(box, root.getBoundingClientRect(), zone),
      };
    }
    context.drag.set({ panel, x: e.clientX, y: e.clientY, target });
  };
  const finish = (drop: boolean) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("keydown", key, true);
    const drag = context.drag.get();
    context.drag.set(null);
    if (!drop || !dragging || !drag) return;
    const layout = context.layout();
    if (drag.target)
      context.change(
        movePanel(layout, panel, drag.target.group, drag.target.zone, drag.target.index),
      );
    else {
      // Dropped on no group: it floats where it was let go.
      const root = context.root.current!.getBoundingClientRect();
      context.change(
        floatPanel(layout, panel, {
          x: drag.x - root.left - 60,
          y: drag.y - root.top - 12,
          width: 360,
          height: 260,
        }),
      );
    }
  };
  const up = () => finish(true);
  const key = (e: KeyboardEvent) => {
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
const PanelContent = memo(function PanelContent({ spec }: { spec: PanelSpec }) {
  return <>{spec.render()}</>;
});

function GroupView({
  group,
  context,
  floating = false,
}: {
  group: TabGroup;
  context: Context;
  floating?: boolean;
}) {
  const close = (panel: string) => context.change(removePanel(context.layout(), panel));
  return (
    <Tabs
      className={css.group}
      data-dock-group={group.id}
      data-floating={floating || undefined}
      selectedKey={group.active}
      onSelectionChange={(key) => context.change(activate(context.layout(), String(key)))}
    >
      <TabList className={css.tabStrip} data-tab-strip aria-label="Panels">
        {group.panels.map((panel) => {
          const spec = context.panels[panel];
          return (
            <Tab key={panel} id={panel} className={css.dockTab}>
              <span
                className={css.dockTabLabel}
                onPointerDown={(event) => startTabDrag(event, panel, context)}
              >
                {spec?.title ?? panel}
              </span>
              {spec?.closable !== false && (
                <span
                  className={css.tabClose}
                  role="button"
                  aria-label={`Close ${spec?.title ?? panel}`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => close(panel)}
                >
                  ×
                </span>
              )}
            </Tab>
          );
        })}
      </TabList>
      <div className={css.groupBody}>
        {group.panels.map((panel) => (
          <TabPanel key={panel} id={panel} className={css.panelBody} shouldForceMount>
            {context.panels[panel] ? <PanelContent spec={context.panels[panel]} /> : null}
          </TabPanel>
        ))}
      </div>
    </Tabs>
  );
}

/** The line between two children of a split: drag it, or focus it and use the arrows. */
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
  const resize = (share: number) =>
    context.change(resizeSplit(context.layout(), split.id, index, share));
  const { moveProps } = useMove({
    onMove({ deltaX, deltaY, pointerType }) {
      if (pointerType === "keyboard") return;
      const size = across ? box.current?.clientWidth : box.current?.clientHeight;
      if (size) resize((across ? deltaX : deltaY) / size);
    },
  });
  const step = 0.02;
  return (
    <div
      {...moveProps}
      className={css.gutter}
      role="separator"
      tabIndex={0}
      aria-orientation={across ? "vertical" : "horizontal"}
      aria-valuenow={Math.round((split.sizes[index] ?? 0) * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      onKeyDown={(event) => {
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

function SplitView({ split, context }: { split: Split; context: Context }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className={css.splitView} style={{ flexDirection: split.direction }}>
      {split.children.map((child, i) => (
        <Fragment key={child.id}>
          {i > 0 && <Gutter split={split} index={i - 1} context={context} box={box} />}
          <div className={css.pane} style={{ flex: `${split.sizes[i]} 1 0` }}>
            <NodeView node={child} context={context} />
          </div>
        </Fragment>
      ))}
    </div>
  );
}

function NodeView({ node, context }: { node: DockNode; context: Context }) {
  return node.kind === "tabs" ? (
    <GroupView group={node} context={context} />
  ) : (
    <SplitView split={node} context={context} />
  );
}

/** The drop zone and the dragged tab's label: alone in re-rendering as the pointer moves. */
function DragOverlay({ context }: { context: Context }) {
  const drag = useStore(context.drag);
  if (!drag) return null;
  return (
    <>
      {drag.target && (
        <div
          className={css.dropZone}
          style={{
            left: drag.target.rect.x,
            top: drag.target.rect.y,
            width: drag.target.rect.width,
            height: drag.target.rect.height,
          }}
        />
      )}
      <div className={css.dragGhost} style={{ left: drag.x + 12, top: drag.y + 12 }}>
        {context.panels[drag.panel]?.title ?? drag.panel}
      </div>
    </>
  );
}

/**
 * The dock: panels in tab groups, groups in resizable splits, and groups
 * floating in windows. Drag a tab onto a group's centre to join its tabs,
 * onto an edge to split beside it, or onto nothing to float it.
 */
export function DockView({ layout, onLayoutChange, panels }: DockViewProps) {
  const root = useRef<HTMLDivElement>(null);
  const current = useRef(layout);
  current.current = layout;
  const drag = useRef(createStore<Drag | null>(null)).current;
  const context: Context = {
    layout: () => current.current,
    change(next) {
      // Several changes may come before the next render: each builds on the last.
      current.current = next;
      onLayoutChange(next);
    },
    panels,
    drag,
    root,
  };
  const area = () => {
    const box = root.current?.getBoundingClientRect();
    return { x: 0, y: 0, width: box?.width ?? 0, height: box?.height ?? 0 };
  };
  return (
    <div ref={root} className={css.dock}>
      {layout.root && <NodeView node={layout.root} context={context} />}
      {layout.floating.map((floating, i) => (
        <Window
          key={floating.group.id}
          title={panels[floating.group.active]?.title ?? floating.group.active}
          rect={floating}
          area={area}
          zIndex={10 + i}
          onRectChange={(rect) =>
            context.change(placeFloating(context.layout(), floating.group.id, rect))
          }
          onFocus={() => {
            if (layout.floating.at(-1) !== floating)
              context.change(raiseFloating(context.layout(), floating.group.id));
          }}
          onClose={() =>
            context.change(floating.group.panels.reduce(removePanel, context.layout()))
          }
        >
          <GroupView group={floating.group} context={context} floating />
        </Window>
      ))}
      <DragOverlay context={context} />
    </div>
  );
}
