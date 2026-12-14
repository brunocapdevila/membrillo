/**
 * What went wrong on the page, in a status bar: always there, an icon and a count in a slot of
 * fixed width (quiet at 0, a red badge after), so nothing beside it moves as errors come. It opens a
 * console above it: a row an error, newest first, its message, where it came from and when; a row
 * opens to its stack, with a Copy; Clear empties it. It never opens by itself. A pure view: the
 * app gives the entries (milundo-errors' log) and what Clear does.
 */
import { Button, Dialog, DialogTrigger, Popover } from "../index.ts";
import * as css from "@membrillo/design/styles/workbench-errors";
import { ErrorIcon } from "./icons.tsx";

/** One error as the indicator shows it (milundo-errors' `LoggedError`). */
export interface ShownError {
  readonly id: number;
  /** When, in ms since the epoch. */
  readonly at: number;
  readonly from: string;
  readonly message: string;
  /** Shown when its row is open, copied whole by Copy. */
  readonly detail: string;
}

export interface ErrorsIndicatorProps {
  entries: readonly ShownError[];
  onClear: () => void;
  /** Where Copy puts an error's detail: the clipboard by default. */
  copy?: (text: string) => void;
}

const clipboard = (text: string) => void navigator.clipboard?.writeText(text).catch(() => {});

/** A console's time: 14:03:07.215. */
const clock = (at: number) => {
  const time = new Date(at);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(time.getHours())}:${two(time.getMinutes())}:${two(time.getSeconds())}.${String(time.getMilliseconds()).padStart(3, "0")}`;
};

/** The count in its slot: never wider than two figures (the log keeps fifty). */
const counted = (n: number) => (n > 99 ? "99+" : String(n));

export function ErrorsIndicator({ entries, onClear, copy = clipboard }: ErrorsIndicatorProps) {
  const n = entries.length;
  const said = n === 0 ? "No errors" : n === 1 ? "1 error" : `${n} errors`;
  return (
    <DialogTrigger>
      <Button
        size="xs"
        intent={n === 0 ? "ghost" : "danger"}
        aria-label={`${said}: open the console`}
        data-errors={n}
        className={`${css.trigger} ${n === 0 ? css.quiet : css.loud}`}
      >
        <ErrorIcon />
        <span className={css.count}>{counted(n)}</span>
      </Button>
      <Popover placement="top end">
        <Dialog aria-label="Errors" className={css.panel}>
          <div className={css.toolbar}>
            <span>Errors · {n}</span>
            <span className={css.spacer} />
            <Button size="xs" intent="ghost" onPress={onClear}>
              Clear
            </Button>
          </div>
          <ol className={css.rows}>
            {n === 0 && <li className={css.empty}>No errors.</li>}
            {[...entries].reverse().map((entry) => (
              <li key={entry.id} className={css.row}>
                <details>
                  <summary className={css.summary}>
                    <span className={css.mark}>
                      <ErrorIcon />
                    </span>
                    <span className={css.message}>{entry.message}</span>
                    <span className={css.source}>
                      {entry.from} {clock(entry.at)}
                    </span>
                  </summary>
                  <div className={css.detail}>
                    <pre className={css.stack}>{entry.detail}</pre>
                    <Button size="xs" intent="ghost" onPress={() => copy(entry.detail)}>
                      Copy
                    </Button>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
