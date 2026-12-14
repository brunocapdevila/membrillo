import {
  meter,
  meterBar,
  meterClip,
  meterHeld,
  meterLit,
  meterReduction,
} from "@membrillo/design/styles/meter";
import type { CSSProperties, Ref } from "react";

export interface LevelMeterProps {
  /** What it measures, said to assistive tech ("drums: level"). */
  label: string;
  /** Lying down (the default) or upright, lit from its foot. */
  orientation?: "horizontal" | "vertical";
  /** Where the level is on its travel, 0 to 1. Left out by a host that writes `--meter-level` on its element each frame. */
  level?: number;
  /** The highest it reached, held: a tick there (0: none). `--meter-held` for a host writing it. */
  held?: number;
  /** The sound passed full scale: its clip light is lit. `data-clipping` for a host writing it. */
  clipping?: boolean;
  /** A second bar for what is taken away, 0 to 1 (a limiter's reduction, a duck); left out: none. `--meter-reduction`. */
  reduction?: number;
  /** Where amber and red begin on the travel: by default 0.8 and 0.95 (−12 and −3 dB over −60 to 0). */
  warn?: number;
  hot?: number;
  /** No clip light (a host showing its own). */
  noClip?: boolean;
  className?: string;
  /** Its element: what a host draws to each frame, with no render (`style.setProperty`, `toggleAttribute`). */
  ref?: Ref<HTMLDivElement>;
}

/**
 * A level meter in LED segments, as on a mixing desk (see its styles). Pure:
 * it reads no sound. Its host says where the level is, by props for one
 * that renders as the level moves, or by writing the same values on its
 * element each frame for one that would rather not.
 */
export function LevelMeter({
  label,
  orientation = "horizontal",
  level,
  held,
  clipping,
  reduction,
  warn,
  hot,
  noClip = false,
  className,
  ref,
}: LevelMeterProps) {
  const values = {
    ...(level !== undefined && { "--meter-level": level }),
    ...(held !== undefined && { "--meter-held": held }),
    ...(reduction !== undefined && { "--meter-reduction": reduction }),
    ...(warn !== undefined && { "--meter-warn": warn }),
    ...(hot !== undefined && { "--meter-hot": hot }),
  } as CSSProperties;
  return (
    <div
      ref={ref}
      className={className ? `${meter} ${className}` : meter}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={1}
      // A level its host writes on the element each frame is not said each frame: it is live.
      aria-valuenow={level ?? 0}
      aria-valuetext={level === undefined ? "live" : undefined}
      data-orientation={orientation}
      data-clipping={clipping ? "" : undefined}
      style={values}
    >
      {!noClip && <span className={meterClip} />}
      <div className={meterBar}>
        <div className={meterLit} />
        <div className={meterHeld} />
      </div>
      {reduction !== undefined && <div className={meterReduction} />}
    </div>
  );
}
