import { defaultInspectorLook, type InspectorLook } from "membrillo-inspector-object";
import { createContext, useContext } from "react";

/**
 * How nesting is drawn below it, an app's choices (an editor's `inspector.*` settings): every
 * object inspector and `Tree` reads it; an inspector's own `look` wins over it.
 */
export const InspectorLookContext = createContext<Partial<InspectorLook>>({});

/** The look in force here: the app's choices over the defaults. */
export function useInspectorLook(): InspectorLook {
  return { ...defaultInspectorLook, ...useContext(InspectorLookContext) };
}
