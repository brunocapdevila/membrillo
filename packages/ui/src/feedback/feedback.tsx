import { dropZone, label as labelStyle } from "@membrillo/design/styles/field";
import {
  progress,
  progressFill,
  progressTrack,
  progressValue,
  spinner,
  type ProgressFillVariants,
} from "@membrillo/design/styles/progress";
import {
  DropZone as AriaDropZone,
  Label,
  Meter as AriaMeter,
  ProgressBar as AriaProgressBar,
  type DropZoneProps,
  type MeterProps as AriaMeterProps,
  type ProgressBarProps as AriaProgressBarProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";

type Tone = NonNullable<NonNullable<ProgressFillVariants>["tone"]>;

export type ProgressBarProps = AriaProgressBarProps & {
  label?: string;
  /** Whether the value shows beside the label. */
  showValue?: boolean;
  tone?: Tone;
};

/** Progress of a task: a percentage, or a sweep while its length is unknown. */
export function ProgressBar({
  label,
  showValue = true,
  tone,
  className,
  ...props
}: ProgressBarProps) {
  return (
    <AriaProgressBar {...props} className={withClass(progress, className)}>
      {({ percentage, valueText, isIndeterminate }) => (
        <>
          {label && <Label className={labelStyle}>{label}</Label>}
          {showValue && !isIndeterminate && <span className={progressValue}>{valueText}</span>}
          <div className={progressTrack}>
            <div
              className={progressFill({ tone, indeterminate: isIndeterminate })}
              style={isIndeterminate ? undefined : { width: `${percentage}%` }}
            />
          </div>
        </>
      )}
    </AriaProgressBar>
  );
}

export type MeterProps = AriaMeterProps & {
  label?: string;
  showValue?: boolean;
  /** Its colour; by default it warns past 70% and alarms past 90%. */
  tone?: Tone;
};

/** A quantity within a known range: storage used, memory, a frame budget. */
export function Meter({ label, showValue = true, tone, className, ...props }: MeterProps) {
  return (
    <AriaMeter {...props} className={withClass(progress, className)}>
      {({ percentage, valueText }) => (
        <>
          {label && <Label className={labelStyle}>{label}</Label>}
          {showValue && <span className={progressValue}>{valueText}</span>}
          <div className={progressTrack}>
            <div
              className={progressFill({
                tone:
                  tone ?? (percentage > 90 ? "danger" : percentage > 70 ? "warning" : "success"),
              })}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </>
      )}
    </AriaMeter>
  );
}

/** A spinner: an indeterminate progress bar drawn as a ring, the size of the text. */
export function Spinner({ "aria-label": label = "Loading", ...props }: AriaProgressBarProps) {
  return (
    <AriaProgressBar {...props} aria-label={label} isIndeterminate>
      <span className={spinner} />
    </AriaProgressBar>
  );
}

/** Somewhere to drop files or dragged items, also reachable by keyboard and paste. */
export function DropZone({ className, ...props }: DropZoneProps) {
  return <AriaDropZone {...props} className={withClass(dropZone, className)} />;
}
