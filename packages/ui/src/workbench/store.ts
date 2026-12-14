import { useSyncExternalStore } from "react";

/**
 * A value outside React that the workbench's own components share (a header's slot, a drag in progress).
 * Private to the workbench: an app keeps its state in its own stores and hands the workbench props.
 */
export interface Store<T> {
  get: () => T;
  /** The next value, or a function of the current one. */
  set: (value: T | ((current: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      const made = typeof next === "function" ? (next as (current: T) => T)(value) : next;
      if (Object.is(value, made)) return;
      value = made;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      const entry = () => listener();
      listeners.add(entry);
      return () => {
        listeners.delete(entry);
      };
    },
  };
}

/** A store's value in a component, which renders again when it changes. */
export const useStore = <T>(store: Store<T>): T =>
  useSyncExternalStore(store.subscribe, store.get, store.get);
