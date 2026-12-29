/** Observable browser state, independent of React, the DOM and storage. */
import {
  back,
  forward,
  go,
  here,
  samePlace,
  startAt,
  type ExplorerSession,
  type ExplorerView,
  type Place,
  type Resource,
  type Travels,
} from "./explorer.ts";

export interface ExplorerViewDefinition {
  readonly id: string;
  readonly label: string;
}

export interface ExplorerState extends ExplorerSession {
  travels: Travels;
  selection: readonly string[];
  searchCollapsed: readonly string[];
  views: readonly ExplorerViewDefinition[];
  reveal?: string;
}

export interface ExplorerModel {
  snapshot(this: void): ExplorerState;
  subscribe(this: void, listener: () => void): () => void;
  update(this: void, change: Partial<Omit<ExplorerState, "place" | "views">>): void;
  /**
   * Notes where the person scrolled to, telling no listener: the page shows
   * it already, so nothing is drawn again for it. The next snapshot has it.
   */
  scrolled(this: void, scrollTop: number): void;
  goTo(this: void, place: Place): void;
  back(this: void): void;
  forward(this: void): void;
  choose(this: void, key: string | undefined): void;
  /** Filters by words: what was chosen stays chosen, shown again once nothing filters. */
  filter(this: void, text: string): void;
  /** Keeps only resources of `kinds` (every kind when none), as `filter` does words. */
  filterKinds(this: void, kinds: readonly string[]): void;
  setView(this: void, id: ExplorerView): void;
  registerView(this: void, view: ExplorerViewDefinition): () => void;
  reconcileViews(this: void): void;
  /** Removes selections whose resources disappeared; unknown restored ids may arrive later. */
  resources(this: void, records: readonly Resource[]): void;
}

/** What the words of the filter leave as it was (they start the scroll and the folds of a search anew). */
const besideWords = [
  "travels",
  "view",
  "kinds",
  "chosen",
  "reveal",
  "selection",
  "expanded",
  "viewState",
  "views",
] as const;

/** Whether the words of the filter are all that changed between two states: someone is typing. */
export const wordsAlone = (before: ExplorerState, after: ExplorerState) =>
  before.filter !== after.filter && besideWords.every((part) => before[part] === after[part]);

function immutable<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) immutable(child);
    Object.freeze(value);
  }
  return value;
}

function frozen(state: ExplorerState, previous?: ExplorerState): ExplorerState {
  const travels =
    state.travels === previous?.travels
      ? state.travels
      : Object.freeze({
          places: Object.freeze(
            state.travels.places.map((place) => Object.freeze({ ...place })),
          ) as Travels["places"],
          at: state.travels.at,
        });
  return Object.freeze({
    ...state,
    place: here(travels),
    travels,
    expanded:
      state.expanded === previous?.expanded
        ? state.expanded
        : (Object.freeze([...state.expanded]) as unknown as string[]),
    selection:
      state.selection === previous?.selection
        ? state.selection
        : Object.freeze([...state.selection]),
    searchCollapsed:
      state.searchCollapsed === previous?.searchCollapsed
        ? state.searchCollapsed
        : Object.freeze([...state.searchCollapsed]),
    views:
      state.views === previous?.views
        ? state.views
        : Object.freeze(state.views.map((view) => Object.freeze({ ...view }))),
    viewState:
      state.viewState === previous?.viewState
        ? state.viewState
        : immutable(structuredClone(state.viewState ?? {})),
  });
}

export function createExplorerModel({
  start = { kind: "favorites" },
  resume,
}: { start?: Place; resume?: ExplorerSession } = {}): ExplorerModel {
  const listeners = new Set<() => void>();
  const registrations = new Map<string, { view: ExplorerViewDefinition; owners: number }>();
  let known = new Set<string>();
  let state = frozen({
    place: resume?.place ?? start,
    travels: startAt(resume?.place ?? start),
    view: resume?.view ?? "grid",
    chosen: resume?.chosen,
    filter: resume?.filter ?? "",
    kinds: resume?.kinds ?? [],
    expanded: resume?.expanded ?? [],
    scrollTop: resume?.scrollTop ?? 0,
    selection: resume?.selection ?? (resume?.chosen ? [resume.chosen] : []),
    searchCollapsed: [],
    views: [],
    viewState: resume?.viewState ?? {},
  });
  const publish = (next: ExplorerState) => {
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    state = frozen(next, state);
    for (const listener of listeners) listener();
  };
  const update: ExplorerModel["update"] = (change) => {
    const next = { ...state, ...change };
    publish({ ...next, place: here(next.travels) });
  };
  const travel = (travels: Travels) => {
    if (samePlace(here(travels), state.place)) return;
    update({
      travels,
      chosen: undefined,
      reveal: undefined,
      selection: [],
      filter: "",
      scrollTop: 0,
      searchCollapsed: [],
    });
  };
  const reconcileViews = () => {
    if (registrations.size && !registrations.has(state.view))
      update({ view: registrations.keys().next().value! });
  };
  return {
    snapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update,
    scrolled: (scrollTop) => {
      if (scrollTop !== state.scrollTop) state = frozen({ ...state, scrollTop }, state);
    },
    goTo: (place) => travel(go(state.travels, place)),
    back: () => travel(back(state.travels)),
    forward: () => travel(forward(state.travels)),
    choose: (key) =>
      update({ chosen: key, reveal: key, selection: key === undefined ? [] : [key] }),
    filter: (text) => update({ filter: text, searchCollapsed: [], scrollTop: 0 }),
    filterKinds: (kinds) => update({ kinds: [...kinds], searchCollapsed: [], scrollTop: 0 }),
    setView: (view) => {
      if (registrations.size && !registrations.has(view)) return;
      update({ view });
    },
    registerView: (definition) => {
      const view = { ...definition };
      const existing = registrations.get(view.id);
      if (existing) existing.owners++;
      else registrations.set(view.id, { view, owners: 1 });
      publish({ ...state, views: [...registrations.values()].map((entry) => entry.view) });
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        const entry = registrations.get(view.id)!;
        if (--entry.owners > 0) return;
        registrations.delete(view.id);
        publish({ ...state, views: [...registrations.values()].map((entry) => entry.view) });
        queueMicrotask(reconcileViews);
      };
    },
    reconcileViews,
    resources: (records) => {
      const next = new Set(records.map((record) => record.key));
      const removed = (key: string) => known.has(key) && !next.has(key);
      update({
        chosen: state.chosen !== undefined && removed(state.chosen) ? undefined : state.chosen,
        reveal: state.reveal !== undefined && removed(state.reveal) ? undefined : state.reveal,
        selection: state.selection.filter((key) => !removed(key)),
      });
      known = next;
    },
  };
}
