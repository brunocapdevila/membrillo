/**
 * A group's maximise: the whole dock, or with Shift its column, with Alt its row. Pointed at, or
 * with focus, its arrows turn to say which a press would do, and draw in when it would restore.
 */
import { Button } from "../index.ts";
import { useState, useSyncExternalStore } from "react";
import * as css from "@membrillo/design/styles/workbench";
import type { Direction } from "./dock.ts";
import { MaximizeIcon, RestoreIcon } from "./icons.tsx";

/** How far a group is maximised: the whole dock, or its row or column. */
export type Extent = "dock" | Direction;

interface Keys {
  shiftKey: boolean;
  altKey: boolean;
}

/** The direction the keys held ask for; none is the whole dock. */
export const directionOf = ({ shiftKey, altKey }: Keys): Direction | undefined => {
  if (shiftKey === altKey) return undefined;
  return shiftKey ? "column" : "row";
};

/** The keys held, as text: the same until one changes. */
let held = "";
function followKeys(changed: () => void) {
  const listening = new AbortController();
  const read = (event: KeyboardEvent | PointerEvent) => {
    const next = directionOf(event) ?? "";
    if (next === held) return;
    held = next;
    changed();
  };
  const options = { signal: listening.signal, capture: true };
  addEventListener("keydown", read, options);
  addEventListener("keyup", read, options);
  // A key let go while another window had focus is never heard.
  addEventListener("pointermove", read, options);
  return () => listening.abort();
}
const notFollowing = () => () => {};

const names: Record<Extent, string> = {
  dock: "Maximise group",
  column: "Maximise in its column",
  row: "Maximise in its row",
};

export function MaximizeButton({
  now,
  extentAfter,
  onPress,
}: {
  /** How far it is maximised, if it is. */
  now: Extent | undefined;
  /** What a press asking for this would make it: none, restored. */
  extentAfter: (along: Direction | undefined) => Extent | undefined;
  onPress: (along: Direction | undefined) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Only the button aimed at follows the keys: the others stay still while someone types.
  const aimed = hovered || focused;
  const along = useSyncExternalStore(
    aimed ? followKeys : notFollowing,
    () => (aimed ? held : ""),
    () => "",
  );
  const next = extentAfter((along || undefined) as Direction | undefined);
  return (
    <Button
      intent="ghost"
      size="xs"
      iconOnly
      className={css.maximizeButton}
      data-maximized={now}
      aria-label={next ? names[next] : "Restore group"}
      onHoverChange={setHovered}
      onFocusChange={setFocused}
      onPress={(event) => onPress(directionOf(event))}
    >
      <span className={css.maximizeArrows} data-extent={next ?? now}>
        {next ? <MaximizeIcon /> : <RestoreIcon />}
      </span>
    </Button>
  );
}
