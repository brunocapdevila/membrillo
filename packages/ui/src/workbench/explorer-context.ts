import {
  createContext,
  useContext,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import type { Resource, Entry, Place, ExplorerLocation } from "./explorer.ts";
import type { ExplorerModel, ExplorerState } from "./explorer-model.ts";
export interface ExplorerContextValue<R extends Resource = Resource> {
  model: ExplorerModel;
  state: ExplorerState;
  resources: readonly R[];
  locations: readonly ExplorerLocation[];
  entries: readonly Entry<R>[];
  selection: readonly R[];
  selectionMode: "single" | "multiple";
  view: string;
  goTo(place: Place): void;
  setView(id: string): void;
  choose(resource: R): void;
  select(resources: readonly R[]): void;
  open(resource: R): void;
  favorite(resource: R): void;
  canMove(resource: R): boolean;
  move?: (
    resources: readonly R[],
    destination: { location: string; folder: string },
  ) => void | Promise<void>;
  actions(this: void, resource: R, options?: { label?: string }): ReactNode;
  detail(resource: R): ReactNode;
  badges(resource: R): ReactNode;
  /** The resource's star, on or off, as a row draws it: pressing it tells the app (`favorite`). */
  star(resource: R): ReactNode;
  picture(resource: R): ReactNode;
  preview(resource: R): ReactNode;
  contextMenu(
    resource: R,
    event: { preventDefault(): void; clientX: number; clientY: number },
  ): void;
  frameProps: HTMLAttributes<HTMLDivElement>;
  contentProps: HTMLAttributes<HTMLDivElement> & {
    ref: RefObject<HTMLDivElement | null>;
    /** Marks the element that scrolls the resources. */
    "data-explorer-content": true;
  };
  navigation: ReactNode;
  breadcrumbs: ReactNode;
  viewPicker: ReactNode;
  search: ReactNode;
  places: ReactNode;
  body: ReactNode;
  footer: ReactNode;
}
export const ExplorerContext = createContext<ExplorerContextValue | null>(null);
export function useExplorer<R extends Resource = Resource>(): ExplorerContextValue<R> {
  const value = useContext(ExplorerContext);
  if (!value) throw new Error("Explorer components need Explorer.Root.");
  return value as unknown as ExplorerContextValue<R>;
}
