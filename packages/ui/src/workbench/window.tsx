import { Button } from "membrillo-ui";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { useMove } from "react-aria";
import * as css from "./workbench.css.ts";
import { constrain, resizeRect, type Edges, type Rect } from "./windows.ts";

export interface WindowProps {
  title: ReactNode;
  rect: Rect;
  /** The area the window lives in, for keeping it within reach. */
  area: () => Rect;
  onRectChange: (rect: Rect) => void;
  onFocus?: () => void;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  maximized?: boolean;
  zIndex?: number;
  children: ReactNode;
}

const handles: { edges: Edges; style: CSSProperties; cursor: string }[] = [
  { edges: { top: true }, style: { top: -3, left: 6, right: 6, height: 6 }, cursor: "ns-resize" },
  {
    edges: { bottom: true },
    style: { bottom: -3, left: 6, right: 6, height: 6 },
    cursor: "ns-resize",
  },
  { edges: { left: true }, style: { left: -3, top: 6, bottom: 6, width: 6 }, cursor: "ew-resize" },
  {
    edges: { right: true },
    style: { right: -3, top: 6, bottom: 6, width: 6 },
    cursor: "ew-resize",
  },
  {
    edges: { top: true, left: true },
    style: { top: -4, left: -4, width: 10, height: 10 },
    cursor: "nwse-resize",
  },
  {
    edges: { top: true, right: true },
    style: { top: -4, right: -4, width: 10, height: 10 },
    cursor: "nesw-resize",
  },
  {
    edges: { bottom: true, left: true },
    style: { bottom: -4, left: -4, width: 10, height: 10 },
    cursor: "nesw-resize",
  },
  {
    edges: { bottom: true, right: true },
    style: { bottom: -4, right: -4, width: 10, height: 10 },
    cursor: "nwse-resize",
  },
];

/** Follows a drag from where it started, so rounding never drifts. */
function useDrag(rect: Rect, onDrag: (start: Rect, dx: number, dy: number) => void) {
  const drag = useRef({ start: rect, dx: 0, dy: 0 });
  return useMove({
    onMoveStart() {
      drag.current = { start: rect, dx: 0, dy: 0 };
    },
    onMove({ deltaX, deltaY }) {
      drag.current.dx += deltaX;
      drag.current.dy += deltaY;
      onDrag(drag.current.start, drag.current.dx, drag.current.dy);
    },
  }).moveProps;
}

function ResizeHandle({
  edges,
  style,
  cursor,
  rect,
  onResize,
}: (typeof handles)[number] & {
  rect: Rect;
  onResize: (rect: Rect) => void;
}) {
  const moveProps = useDrag(rect, (start, dx, dy) => onResize(resizeRect(start, edges, dx, dy)));
  return <div {...moveProps} className={css.resizeHandle} style={{ ...style, cursor }} />;
}

/**
 * A floating window: drag its title bar to move it, its edges to resize it,
 * double-click the title to maximise. It never leaves reach of its area.
 */
export function Window({
  title,
  rect,
  area,
  onRectChange,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  maximized = false,
  zIndex,
  children,
}: WindowProps) {
  const place = (next: Rect) => onRectChange(constrain(next, area()));
  const moveProps = useDrag(rect, (start, dx, dy) =>
    place({ ...start, x: start.x + dx, y: start.y + dy }),
  );
  return (
    <section
      className={css.window}
      data-maximized={maximized || undefined}
      style={
        maximized
          ? { zIndex }
          : { left: rect.x, top: rect.y, width: rect.width, height: rect.height, zIndex }
      }
      onPointerDownCapture={onFocus}
      aria-label={typeof title === "string" ? title : undefined}
    >
      <header
        {...(maximized ? {} : moveProps)}
        className={css.titleBar}
        onDoubleClick={onToggleMaximize}
      >
        <span className={css.windowTitle}>{title}</span>
        {/* Buttons press without starting a move. */}
        <span onPointerDown={(event) => event.stopPropagation()} style={{ display: "flex" }}>
          {onMinimize && (
            <Button intent="ghost" size="xs" iconOnly aria-label="Minimise" onPress={onMinimize}>
              –
            </Button>
          )}
          {onToggleMaximize && (
            <Button
              intent="ghost"
              size="xs"
              iconOnly
              aria-label={maximized ? "Restore" : "Maximise"}
              onPress={onToggleMaximize}
            >
              {maximized ? "❐" : "□"}
            </Button>
          )}
          {onClose && (
            <Button intent="ghost" size="xs" iconOnly aria-label="Close" onPress={onClose}>
              ×
            </Button>
          )}
        </span>
      </header>
      <div className={css.windowBody}>{children}</div>
      {!maximized &&
        handles.map((handle, i) => (
          <ResizeHandle key={i} {...handle} rect={rect} onResize={place} />
        ))}
    </section>
  );
}
