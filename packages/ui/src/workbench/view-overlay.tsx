import type { ReactNode, Ref } from "react";
import * as css from "@membrillo/design/styles/workbench";
import { iconStroke } from "../icons/stroke.ts";

export interface ViewOverlayProps {
  /** Marks, at points of the surface it covers. */
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
  /** Over a surface that draws in layers of its own (React Flow's nodes): its level among them. */
  zIndex?: number;
}

/**
 * A layer over a surface (a viewport, a timeline) for marks drawn at points
 * of it: other people's pointers, pins. It covers its positioned parent and
 * takes no pointer: what is under it is clicked through it.
 */
export function ViewOverlay({ children, ref, zIndex }: ViewOverlayProps) {
  return (
    <div
      ref={ref}
      className={css.viewOverlay}
      style={zIndex === undefined ? undefined : { zIndex }}
    >
      {children}
    </div>
  );
}

export interface CursorMarkProps {
  /** Where its tip is, in pixels from the overlay's top left. */
  x: number;
  y: number;
  /** Whose it is. */
  name: string;
  /** Their colour: the arrow's and the name's ground. */
  color: string;
}

/** Someone else's pointer: an arrow at a point, their name beside it, in their colour. */
export function CursorMark({ x, y, name, color }: CursorMarkProps) {
  return (
    <div
      role="img"
      aria-label={`${name}'s pointer`}
      className={css.cursorMark}
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
        <path
          d="M1.5 1.5v13l3.6-3.3 2.4 5.3 2.2-1-2.4-5.2h4.9z"
          fill={color}
          stroke="#fff"
          strokeWidth={iconStroke}
          strokeLinejoin="round"
        />
      </svg>
      <span className={css.cursorName} style={{ background: color }}>
        {name}
      </span>
    </div>
  );
}
