/** What the explorer draws of its model: at once, but for the words being typed in the filter. */
import { startTransition, useLayoutEffect, useState } from "react";
import { wordsAlone, type ExplorerModel } from "./explorer-model.ts";

/**
 * The model's state, as it is to be drawn. Words typed in the filter come in a transition: what
 * they find is drawn between frames and let go of for the next letter, and the field, which reads
 * the model itself, shows each letter at once. Anything else that changes brings the words with it.
 *
 * A scroll is told to nobody (`ExplorerModel.scrolled`): where one is wanted as it is now, ask the
 * model.
 */
export function useExplorerState(model: ExplorerModel) {
  const [heard, setHeard] = useState(() => ({ model, state: model.snapshot() }));
  useLayoutEffect(() => {
    let last = model.snapshot();
    const hear = () => {
      const state = model.snapshot();
      const typed = wordsAlone(last, state);
      last = state;
      if (typed) startTransition(() => setHeard({ model, state }));
      else setHeard({ model, state });
    };
    // What the views said as they mounted, before this listened.
    setHeard((heard) =>
      heard.model === model && heard.state === last ? heard : { model, state: last },
    );
    return model.subscribe(hear);
  }, [model]);
  return heard.model === model ? heard.state : model.snapshot();
}
