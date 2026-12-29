import { Button, Tooltip, TooltipTrigger } from "../index.ts";
import type { ReactNode } from "react";
import * as css from "@membrillo/design/styles/workbench";
import { Icon } from "../icons/icon.tsx";

export interface ViewGizmoControlsProps {
  /** A view in depth: false for a flat one, seen orthographic, with no floor to show (both buttons off). */
  deep: boolean;
  /** Whether the camera is orthographic (shown as a box), else perspective (a frustum). */
  orthographic: boolean;
  /** Whether the floor's grid is shown, where the row has its button (`onFloor`). */
  floor?: boolean;
  /** Asked to switch the projection: orthographic when `on`. */
  onProjection: (on: boolean) => void;
  /** Asked to show the floor or not. No floor button unless given: a host may offer it elsewhere. */
  onFloor?: (on: boolean) => void;
  /** What the floor button's tooltip says it is; "Floor · a grid on the ground" unless said. */
  floorTitle?: string;
  /** What the projection button's tooltip says when the view is flat; "A flat view is seen orthographic" unless said. */
  flatTitle?: string;
  /**
   * Fly (a paper plane), where the host's camera flies (`virtual-camera/fly`): pressed while it
   * flies, off where it cannot (a flat view, a camera of another's). None unless given.
   */
  fly?: {
    readonly on: boolean;
    readonly available: boolean;
    readonly onFly: (on: boolean) => void;
    /** Its tooltip; how to fly unless said. */
    readonly title?: string;
  };
  /**
   * Frame (four corners), first in the row: the camera brought to what is selected, or to
   * everything when nothing is (the host's F). None unless given.
   */
  frame?: {
    readonly onFrame: () => void;
    /** Its tooltip; what F frames unless said. */
    readonly title?: string;
  };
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
const Drawn = ({ path }: { path: string }) => (
  <Icon viewBox="0 0 20 20" size={16}>
    <path d={path} />
  </Icon>
);

/** Perspective: a small near face and a big far one, their corners joined (a frustum). */
const frustum =
  "M2.5 8h3v4h-3zM11 2.5h6.5v15H11zM2.5 8 11 2.5M5.5 8l12-5.5M2.5 12l8.5 5.5M5.5 12l12 5.5";
/** Orthographic: two faces the same size, their corners joined by parallels (a box). */
const box =
  "M2.5 6.5h9v10h-9zM8.5 3.5h9v10h-9zM2.5 6.5l6-3M11.5 6.5l6-3M2.5 16.5l6-3M11.5 16.5l6-3";

/** The projection: a frustum for perspective, a box for orthographic; a flat view's is a box, off. */
function ProjectionButton({
  deep,
  orthographic,
  flatTitle,
  onProjection,
}: Pick<ViewGizmoControlsProps, "deep" | "orthographic" | "onProjection"> & {
  flatTitle: string;
}) {
  const ortho = !deep || orthographic;
  const now = orthographic ? "Orthographic" : "Perspective";
  const next = orthographic ? "perspective" : "orthographic";
  return (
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
        <Drawn path={ortho ? box : frustum} />
      </Button>
      <Tooltip>
        {deep ? `${now} · a press switches to ${next}, keeping orbit and framing` : flatTitle}
      </Tooltip>
    </TooltipTrigger>
  );
}

/** Frame: four corners, as gizmundo's `viewIcons.frame`. */
function FrameButton({
  onFrame,
  title = "Frame · F · the selection, or everything when nothing is selected",
}: NonNullable<ViewGizmoControlsProps["frame"]>) {
  return (
    <TooltipTrigger delay={300}>
      <Button size="sm" iconOnly aria-label="Frame" onPress={onFrame}>
        <Drawn path="M7 3H3V7M13 3H17V7M3 13V17H7M13 17H17V13" />
      </Button>
      <Tooltip>{title}</Tooltip>
    </TooltipTrigger>
  );
}

/** Fly (`ViewGizmoControls`' `fly`): pressed while the camera flies, off where it cannot. */
export type FlyButtonProps = NonNullable<ViewGizmoControlsProps["fly"]>;

/**
 * Fly: a paper plane, pressed while the camera flies, off where it cannot. `ViewGizmoControls`
 * draws it beside the projection and the floor; a view without those draws it alone (the lab).
 */
export function FlyButton({
  on,
  available,
  onFly,
  title = "Fly the camera · ⇧F · W A S D, the arrows or a drag look round",
}: FlyButtonProps) {
  return (
    <TooltipTrigger delay={300}>
      <Button
        size="sm"
        iconOnly
        aria-label="Fly"
        aria-pressed={on}
        isDisabled={!available}
        onPress={() => onFly(!on)}
      >
        {/* A paper plane, drawn as the floor's and the projection's icons are. */}
        <Drawn path="M2.5 9.5 17.5 3l-4.5 14-3.5-6.5zM9.5 10.5l8-7.5" />
      </Button>
      <Tooltip>{title}</Tooltip>
    </TooltipTrigger>
  );
}

export function ViewGizmoControls({
  deep,
  orthographic,
  floor = false,
  onProjection,
  onFloor,
  floorTitle = "Floor · a grid on the ground",
  flatTitle = "A flat view is seen orthographic",
  className,
  fly,
  frame,
  children,
}: ViewGizmoControlsProps) {
  return (
    <div
      className={className ? `${css.viewGizmoControls} ${className}` : css.viewGizmoControls}
      role="toolbar"
      aria-label="View gizmo controls"
    >
      {frame && <FrameButton {...frame} />}
      <ProjectionButton
        deep={deep}
        orthographic={orthographic}
        flatTitle={flatTitle}
        onProjection={onProjection}
      />
      {onFloor && (
        <TooltipTrigger delay={300}>
          <Button
            size="sm"
            iconOnly
            aria-label="Floor"
            aria-pressed={deep && floor}
            isDisabled={!deep}
            onPress={() => onFloor(!floor)}
          >
            <Drawn path="m3 7 7-4 7 4v6l-7 4-7-4zM3 7l7 4 7-4M10 11v6M6.5 5l7 4v6M13.5 5l-7 4v6M3 10l7 4 7-4" />
          </Button>
          <Tooltip>{floorTitle}</Tooltip>
        </TooltipTrigger>
      )}
      {fly && <FlyButton {...fly} />}
      {children}
    </div>
  );
}
