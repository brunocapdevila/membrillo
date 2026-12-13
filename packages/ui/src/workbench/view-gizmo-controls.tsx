import { Button, Tooltip, TooltipTrigger } from "membrillo-ui";
import type { ReactNode } from "react";
import * as css from "./workbench.css.ts";

export interface ViewGizmoControlsProps {
  /** A view in depth: false for a flat one, seen orthographic, with no floor to show (both buttons off). */
  deep: boolean;
  /** Whether the camera is orthographic (shown "Ortho"), else perspective ("Persp"). */
  orthographic: boolean;
  /** Whether the floor's grid is shown. */
  floor: boolean;
  /** Asked to switch the projection: orthographic when `on`. */
  onProjection: (on: boolean) => void;
  /** Asked to show the floor or not. */
  onFloor: (on: boolean) => void;
  /** What the floor button's tooltip says it is; "Floor · a grid on the ground" unless said. */
  floorTitle?: string;
  /** What the projection button's tooltip says when the view is flat; "A flat view is seen orthographic" unless said. */
  flatTitle?: string;
  /** Where the row sits over the view: the host places it (beside its axes gizmo). */
  className?: string;
  /** More of the host's, at the row's end (a camera's mode): none unless given. */
  children?: ReactNode;
}

/**
 * The buttons beside a 3D view's axes gizmo: the projection ("Persp" or "Ortho", a press
 * switches it, the view keeping what it looks at) and the floor's grid. Pure: what they switch,
 * and where that is kept, is the host's.
 */
export function ViewGizmoControls({
  deep,
  orthographic,
  floor,
  onProjection,
  onFloor,
  floorTitle = "Floor · a grid on the ground",
  flatTitle = "A flat view is seen orthographic",
  className,
  children,
}: ViewGizmoControlsProps) {
  const ortho = !deep || orthographic;
  return (
    <div
      className={className ? `${css.viewGizmoControls} ${className}` : css.viewGizmoControls}
      role="toolbar"
      aria-label="View gizmo controls"
    >
      <TooltipTrigger delay={300}>
        <Button
          size="sm"
          aria-label="Orthographic camera"
          aria-pressed={ortho}
          isDisabled={!deep}
          onPress={() => onProjection(!orthographic)}
        >
          {ortho ? "Ortho" : "Persp"}
        </Button>
        <Tooltip>
          {deep
            ? `Switch to ${orthographic ? "perspective" : "orthographic"} · keep orbit and framing`
            : flatTitle}
        </Tooltip>
      </TooltipTrigger>
      <TooltipTrigger delay={300}>
        <Button
          size="sm"
          iconOnly
          aria-label="Floor"
          aria-pressed={deep && floor}
          isDisabled={!deep}
          onPress={() => onFloor(!floor)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            aria-hidden="true"
          >
            <path d="m3 7 7-4 7 4v6l-7 4-7-4zM3 7l7 4 7-4M10 11v6M6.5 5l7 4v6M13.5 5l-7 4v6M3 10l7 4 7-4" />
          </svg>
        </Button>
        <Tooltip>{floorTitle}</Tooltip>
      </TooltipTrigger>
      {children}
    </div>
  );
}
