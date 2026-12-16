/**
 * Snapping, as a tool strip shows it: one magnet, as Blender's, pressed while any snapping is
 * on (a press turns all three off, or all on), and beside it a chevron opening Move, Rotate and
 * Scale snapping, as Unreal's: each a toggle with its step, membrillo's number field on the steps
 * there are, its − and + to the next. Pure: what is on and the steps are the host's (gizmundo's
 * `Snapping`, kept where the host keeps its settings), told back by `onToggle` and `onStep`.
 */
import {
  Button,
  ChevronIcon,
  Dialog,
  DialogTrigger,
  NumberField,
  Popover,
  Tooltip,
  TooltipTrigger,
} from "../index.ts";
import { useRef } from "react";
import * as css from "@membrillo/design/styles/workbench";
import { Icon } from "../icons/icon.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";

export type SnapKind = "move" | "rotate" | "scale";

export interface SnapControlsProps {
  /** Each kind on or off, and its step: cells or world units, degrees, a scale. */
  snapping: Readonly<Record<SnapKind, { readonly on: boolean; readonly step: number }>>;
  /** The steps each kind offers (gizmundo's `snapSteps`). */
  steps: Readonly<Record<SnapKind, readonly number[]>>;
  onToggle: (kind: SnapKind) => void;
  onStep: (kind: SnapKind, step: number) => void;
  /** A board under the view: a move's step is said in cells. */
  board?: boolean;
  /** The key that inverts snapping during a drag, as the platform names it (⌘, Ctrl). */
  inverting: string;
}

/** A horseshoe magnet, as snapping is drawn in most editors. */
const MagnetIcon = () => <Icon nodes={lucideNodes.magnet} size={16} data-icon="magnet" />;

const kinds = ["move", "rotate", "scale"] as const;

/** What a kind's row in the panel is named by: its tool. */
const kindNames: Readonly<Record<SnapKind, string>> = {
  move: "Move",
  rotate: "Rotate",
  scale: "Scale",
};

const titles: Readonly<Record<SnapKind, string>> = {
  move: "Snap moves",
  rotate: "Snap turns",
  scale: "Snap scale",
};

/** A step as the tooltip says it: cells (or world units), degrees, a scale. */
const stepLabel = (kind: SnapKind, step: number, board = false): string => {
  if (kind === "rotate") return `${step}°`;
  if (kind === "scale") return String(step);
  const amount = step === 0.5 ? "½" : step === 0.25 ? "¼" : String(step);
  return board ? `${amount} cell` : String(step);
};

/** How a kind's step is written in its field: turns in degrees, the rest as numbers. */
const stepFormat: Readonly<Record<SnapKind, Intl.NumberFormatOptions>> = {
  move: {},
  rotate: { style: "unit", unit: "degree" },
  scale: {},
};

/** From the panel's edge to its magnets' edge, in pixels (the popover's border and padding, then the panel's). */
const panelInset = 9.5;

export function SnapControls({
  snapping,
  steps,
  onToggle,
  onStep,
  board = false,
  inverting,
}: SnapControlsProps) {
  /** The magnet first in the group: the panel hangs from it, its magnets under this one. */
  const group = useRef<HTMLSpanElement>(null);
  const any = kinds.some((kind) => snapping[kind].on);
  const summary = kinds
    .filter((kind) => snapping[kind].on)
    .map((kind) => `${kindNames[kind]} ${stepLabel(kind, snapping[kind].step, board)}`)
    .join(", ");
  return (
    <span ref={group} data-snap="all" className={css.snapGroup}>
      <TooltipTrigger delay={300}>
        <Button
          size="sm"
          iconOnly
          aria-label="Snapping"
          aria-pressed={any}
          // All off once any is on; all on from none.
          onPress={() => {
            for (const kind of kinds) if (snapping[kind].on === any) onToggle(kind);
          }}
        >
          <MagnetIcon />
        </Button>
        <Tooltip>{`Snapping · ${any ? summary : "off"} · ${inverting} held while dragging turns it the other way`}</Tooltip>
      </TooltipTrigger>
      <DialogTrigger>
        <Button size="sm" iconOnly intent="ghost" aria-label="Snapping steps">
          <span className={css.snapChevron} aria-hidden>
            <ChevronIcon />
          </span>
        </Button>
        <Popover
          placement="bottom start"
          triggerRef={group}
          // Back by the panel's own inset: its magnets' column under the strip's magnet.
          crossOffset={-panelInset}
        >
          <Dialog aria-label="Snapping steps" className={css.snapPanel}>
            {kinds.map((kind) => {
              const { on, step } = snapping[kind];
              return (
                <span key={kind} data-snap={kind} className={css.snapRow}>
                  <Button
                    size="sm"
                    iconOnly
                    aria-label={titles[kind]}
                    aria-pressed={on}
                    onPress={() => onToggle(kind)}
                  >
                    <MagnetIcon />
                  </Button>
                  <span className={css.snapKind}>{kindNames[kind]}</span>
                  <NumberField
                    aria-label={`${titles[kind]} step`}
                    className={css.snapStep}
                    steppers
                    presets={steps[kind]}
                    formatOptions={stepFormat[kind]}
                    value={step}
                    onChange={(each) => onStep(kind, each)}
                  />
                </span>
              );
            })}
          </Dialog>
        </Popover>
      </DialogTrigger>
    </span>
  );
}
