import { useSyncExternalStore } from "react";

/** A value outside React that components subscribe to: windows, a drag in progress. */
export interface Store<T> {
  get: () => T;
  set: (value: T | ((current: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      value = typeof next === "function" ? (next as (current: T) => T)(value) : next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useStore = <T>(store: Store<T>) =>
  useSyncExternalStore(store.subscribe, store.get, store.get);
