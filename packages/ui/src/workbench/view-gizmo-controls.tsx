import { Button, Tooltip, TooltipTrigger } from "membrillo-ui";
import type { ReactNode } from "react";
import * as css from "./workbench.css.ts";

export interface ViewGizmoControlsProps {
  /** A view in depth: false for a flat one, seen orthographic, with no floor to show (both buttons off). */
  deep: boolean;
  /** Whether the camera is orthographic (shown as a box), else perspective (a frustum). */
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
 * The buttons beside a 3D view's axes gizmo, icons both: the projection (a frustum widening
 * away for perspective, a box for orthographic; a press switches it, the view keeping what it
 * looks at; `data-projection` says which) and the floor's grid. Pure: what they switch,
 * and where that is kept, is the host's.
 */
/** The icons' stroke, as the floor's: a 20-unit box drawn at 16 pixels. */
const Icon = ({ path }: { path: string }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.25"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

/** Perspective: a small near face and a big far one, their corners joined (a frustum). */
const frustum =
  "M2.5 8h3v4h-3zM11 2.5h6.5v15H11zM2.5 8 11 2.5M5.5 8l12-5.5M2.5 12l8.5 5.5M5.5 12l12 5.5";
/** Orthographic: two faces the same size, their corners joined by parallels (a box). */
const box =
  "M2.5 6.5h9v10h-9zM8.5 3.5h9v10h-9zM2.5 6.5l6-3M11.5 6.5l6-3M2.5 16.5l6-3M11.5 16.5l6-3";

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
          iconOnly
          aria-label="Orthographic camera"
          aria-pressed={ortho}
          data-projection={ortho ? "orthographic" : "perspective"}
          isDisabled={!deep}
          onPress={() => onProjection(!orthographic)}
        >
          <Icon path={ortho ? box : frustum} />
        </Button>
        <Tooltip>
          {deep
            ? `${orthographic ? "Orthographic" : "Perspective"} · a press switches to ${orthographic ? "perspective" : "orthographic"}, keeping orbit and framing`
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
          <Icon path="m3 7 7-4 7 4v6l-7 4-7-4zM3 7l7 4 7-4M10 11v6M6.5 5l7 4v6M13.5 5l-7 4v6M3 10l7 4 7-4" />
        </Button>
        <Tooltip>{floorTitle}</Tooltip>
      </TooltipTrigger>
      {children}
    </div>
  );
}
