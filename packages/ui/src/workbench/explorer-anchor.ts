import { useState } from "react";
import type { Key, Selection } from "react-aria-components";

/**
 * The keys a collection is told are selected, with the range's anchor kept.
 * The explorer keeps its selection as plain keys, and a collection given
 * plain keys forgets where a range started: a Shift click then adds the one
 * item clicked, not everything from the last one clicked to it. The
 * selection the collection itself last gave carries that anchor, so while
 * it still holds the same keys it is what the collection is given back.
 */
export function useAnchoredSelection(keys: readonly Key[]) {
  const [given, setGiven] = useState<ReadonlySet<Key>>();
  const same =
    given !== undefined && given.size === keys.length && keys.every((key) => given.has(key));
  return {
    selectedKeys: (same ? given : keys) as Iterable<Key>,
    /** What the collection's `onSelectionChange` gave. */
    keep: (selection: Selection) => setGiven(selection === "all" ? undefined : selection),
  };
}
