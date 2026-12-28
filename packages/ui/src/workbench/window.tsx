import { Button } from "../index.ts";
import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useMove } from "react-aria";
import * as css from "@membrillo/design/styles/workbench";
import { constrain, resizeRect, snapRect, type Edges, type Rect } from "./windows.ts";
import { Icon } from "../icons/icon.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";

export interface WindowProps {
  title: ReactNode;
  rect: Rect;
  /** The area the window lives in, for keeping it within reach. */
  area: () => Rect;
  /** The other windows, whose edges a moved window snaps to, as the area's. */
  others?: () => Rect[];
  onRectChange: (rect: Rect) => void;
  onFocus?: () => void;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  maximized?: boolean;
  /** Lets a little of what it floats over show, frosted; solid where the theme or the system asks. */
  seeThrough?: boolean;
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
    onMove({ deltaX, deltaY, pointerType }) {
      // The title bar has keys of its own; see `Window`.
      if (pointerType === "keyboard") return;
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

/** Pixels a key moves or resizes a window by; Shift for a bigger step. */
const keyStep = (shift: boolean) => (shift ? 64 : 16);

/**
 * A floating window: drag its title bar to move it, its edges to resize it,
 * double-click the title to maximise; moved, it snaps to edges near it. From
 * the keyboard, focus the title bar: arrows move it, Alt+arrows resize it.
 * It never leaves reach of its area.
 */
export function Window({
  title,
  rect,
  area,
  others,
  onRectChange,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  maximized = false,
  seeThrough = false,
  zIndex,
  children,
}: WindowProps) {
  const place = (next: Rect) => onRectChange(constrain(next, area()));
  // Dragged by its title, it snaps flush to the area's edges and the other windows'.
  const moveProps = useDrag(rect, (start, dx, dy) =>
    place(snapRect({ ...start, x: start.x + dx, y: start.y + dy }, area(), others?.() ?? [])),
  );
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (!arrow || maximized || event.target !== event.currentTarget) return;
    event.preventDefault();
    const [dx, dy] = arrow.map((unit) => unit * keyStep(event.shiftKey)) as [number, number];
    if (event.altKey) place(resizeRect(rect, { right: true, bottom: true }, dx, dy));
    else place({ ...rect, x: rect.x + dx, y: rect.y + dy });
  };
  return (
    <section
      className={seeThrough ? `${css.window} ${css.windowSeeThrough}` : css.window}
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
        tabIndex={0}
        aria-label={
          typeof title === "string" ? `${title}: arrows move, Alt+arrows resize` : undefined
        }
        onKeyDown={onKeyDown}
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
              <Icon nodes={lucideNodes.x} size={12} />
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
