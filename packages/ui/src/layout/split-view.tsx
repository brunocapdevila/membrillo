import { splitGutter, splitPane, splitView } from "@membrillo/design/styles/split";
import {
  Children,
  isValidElement,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { useMove } from "react-aria";
import {
  moveBoundary,
  resizedPane,
  shownSize,
  sizeToLimit,
  toggleCollapsed,
  type PaneLimits,
  type PaneState,
} from "./split-model.ts";

export interface PaneProps extends PaneLimits {
  /** Its size in pixels at first; unset, the pane is flexible and takes what is left. */
  defaultSize?: number;
  defaultCollapsed?: boolean;
  /** What the pane holds, for the boundary that resizes it. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** A pane of a SplitView. Rendered by the split view, which reads its props. */
export function Pane(_props: PaneProps): ReactNode {
  return null;
}

export interface SplitViewProps {
  direction?: "row" | "column";
  /** The panes' sizes and collapsed states, for a controlled split view. */
  panes?: PaneState[];
  onPanesChange?: (panes: PaneState[]) => void;
  className?: string;
  style?: CSSProperties;
  /** Pane elements. */
  children: ReactNode;
}

const keyStep = (shift: boolean) => (shift ? 64 : 16);

function Gutter({
  across,
  index,
  limits,
  states,
  ids,
  labels,
  onChange,
}: {
  across: boolean;
  index: number;
  limits: PaneLimits[];
  states: PaneState[];
  ids: string[];
  labels: (string | undefined)[];
  onChange: (states: PaneState[]) => void;
}) {
  const start = useRef(states);
  const moved = useRef(0);
  const [dragging, setDragging] = useState(false);
  const { moveProps } = useMove({
    onMoveStart() {
      start.current = states;
      moved.current = 0;
      setDragging(true);
    },
    onMove({ deltaX, deltaY, pointerType }) {
      if (pointerType === "keyboard") return;
      moved.current += across ? deltaX : deltaY;
      onChange(moveBoundary(limits, start.current, index, moved.current));
    },
    onMoveEnd() {
      setDragging(false);
    },
  });
  const pane = resizedPane(states, index);
  const state = pane === null ? undefined : states[pane]!;
  const paneLimits = pane === null ? undefined : limits[pane]!;
  const toggle = () => {
    // Either neighbour may collapse; the resized one first.
    const which = [pane, index, index + 1].find((i) => i !== null && limits[i]?.collapsible);
    if (which != null) onChange(toggleCollapsed(limits, states, which));
  };
  return (
    <div
      {...moveProps}
      className={splitGutter}
      role="separator"
      tabIndex={pane === null ? undefined : 0}
      aria-orientation={across ? "vertical" : "horizontal"}
      aria-controls={pane === null ? undefined : ids[pane]}
      aria-label={pane === null ? undefined : labels[pane]}
      aria-valuenow={state ? (shownSize(paneLimits!, state) ?? 0) : undefined}
      aria-valuemin={paneLimits?.collapsible ? 0 : paneLimits?.minSize}
      aria-valuemax={paneLimits?.maxSize}
      data-dragging={dragging || undefined}
      data-collapsed={state?.collapsed || undefined}
      onDoubleClick={toggle}
      onKeyDown={(event) => {
        if (pane === null) return;
        const forward = across ? "ArrowRight" : "ArrowDown";
        const back = across ? "ArrowLeft" : "ArrowUp";
        const step = keyStep(event.shiftKey);
        if (event.key === forward) onChange(moveBoundary(limits, states, index, step));
        else if (event.key === back) onChange(moveBoundary(limits, states, index, -step));
        else if (event.key === "Home") onChange(sizeToLimit(limits, states, pane, "min"));
        else if (event.key === "End") onChange(sizeToLimit(limits, states, pane, "max"));
        else if (event.key === "Enter") toggle();
        else return;
        event.preventDefault();
      }}
    />
  );
}

/**
 * Panes side by side, or stacked, with a line between each to drag: for a
 * site's sidebar as much as an editor's. Give every pane but one a size; the
 * one without takes what is left. A collapsible pane collapses when dragged
 * small, and opens again on a double-click or Enter on its line. From the
 * keyboard: arrows resize, Shift for bigger steps, Home and End go to the limits.
 */
export function SplitView({
  direction = "row",
  panes,
  onPanesChange,
  className,
  style,
  children,
}: SplitViewProps) {
  const id = useId();
  const items = Children.toArray(children).filter(
    (child): child is ReactElement<PaneProps> => isValidElement(child) && child.type === Pane,
  );
  const limits = items.map(({ props }) => props as PaneLimits);
  const [own, setOwn] = useState<PaneState[]>(() =>
    items.map(({ props }) => ({
      size: props.defaultSize ?? null,
      collapsed: props.defaultCollapsed ?? false,
    })),
  );
  const states = panes ?? own;
  const change = (next: PaneState[]) => {
    setOwn(next);
    onPanesChange?.(next);
  };
  const across = direction === "row";
  const ids = items.map((_, i) => `${id}-pane-${i}`);
  return (
    <div
      className={className ? `${splitView} ${className}` : splitView}
      style={{ ...style, flexDirection: direction }}
    >
      {items.map(({ props }, i) => {
        const state = states[i] ?? { size: null, collapsed: false };
        const size = shownSize(limits[i]!, state);
        return [
          i > 0 && (
            <Gutter
              key={`gutter-${i}`}
              across={across}
              index={i - 1}
              limits={limits}
              states={states}
              ids={ids}
              labels={items.map((item) => item.props.label)}
              onChange={change}
            />
          ),
          <div
            key={ids[i]}
            id={ids[i]}
            className={props.className ? `${splitPane} ${props.className}` : splitPane}
            data-collapsed={state.collapsed || undefined}
            // A collapsed pane keeps its content mounted, out of reach.
            inert={state.collapsed || undefined}
            style={{
              ...props.style,
              flex: size === null ? "1 1 0" : `0 0 ${size}px`,
              [across ? "minWidth" : "minHeight"]: size === null ? props.minSize : undefined,
            }}
          >
            {props.children}
          </div>,
        ];
      })}
    </div>
  );
}

export type { PaneState };
