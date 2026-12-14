/** Selection previews are independent of the editor and of the chosen visualization. */
import { type CSSProperties, type ReactNode, useSyncExternalStore } from "react";
import { useExplorer } from "./explorer-context.ts";
import { ExplorerEdge, usePanelWidth } from "./explorer-edge.tsx";
import type { Resource } from "./explorer.ts";
import * as css from "@membrillo/design/styles/workbench-explorer";

const previewKey = "panels:preview";
/** Neither the preview nor what it is beside goes under this, whatever the edge is dragged to. */
const roomLeft = 240;
const previewLimits = (edge: HTMLElement) =>
  [roomLeft, Math.max(roomLeft, (edge.parentElement?.clientWidth ?? 0) - roomLeft)] as const;

export function ExplorerBody({ children }: { children?: ReactNode }) {
  const { view } = useExplorer();
  const [width] = usePanelWidth(previewKey);
  return (
    <div
      className={css.body}
      data-view={view}
      data-preview-sized={width === undefined ? undefined : true}
      style={
        width === undefined
          ? undefined
          : ({ "--explorer-preview-width": `${width}px` } as CSSProperties)
      }
    >
      {children}
    </div>
  );
}

/**
 * What is chosen, beside the entries. In columns it is the last column, there once something
 * is chosen: a folder's column is its contents, so nothing chosen leaves the columns the room.
 */
export function ExplorerPreview({ children }: { children?: ReactNode }) {
  const { selection, view } = useExplorer();
  const [width, setWidth] = usePanelWidth(previewKey);
  if (view === "columns" && selection.length === 0) return null;
  return (
    <>
      <ExplorerEdge
        label="Width of the preview"
        className={css.previewEdge}
        panel="after"
        width={width}
        onResize={setWidth}
        limits={previewLimits}
      />
      <aside className={css.preview} aria-label="Asset preview">
        {children ??
          (selection.length === 1 ? (
            <>
              <ExplorerPreviewMedia />
              <ExplorerPreviewDetails />
            </>
          ) : (
            <p className={css.empty}>
              {selection.length
                ? `${selection.length} assets selected. Select one asset to preview.`
                : "Select an asset to preview."}
            </p>
          ))}
      </aside>
    </>
  );
}

export function ExplorerPreviewMedia() {
  const browser = useExplorer();
  const { selection } = browser;
  if (selection.length !== 1) return null;
  const resource = selection[0]!;
  return (
    <div className={css.previewMedia} key={resource.key}>
      {browser.preview(resource)}
    </div>
  );
}

export function ExplorerPreviewDetails() {
  const browser = useExplorer();
  const { selection, locations } = browser;
  if (selection.length !== 1) return null;
  const resource = selection[0]!;
  const location =
    locations.find((location) => location.id === resource.location)?.label ?? resource.location;
  return (
    <div className={css.previewDetails}>
      <h3 className={css.previewName}>{resource.name}</h3>
      {resource.kind && <p className={css.previewKind}>{resource.kind}</p>}
      {resource.description && <p>{resource.description}</p>}
      {browser.detail(resource)}
      <dl className={css.previewInformation}>
        <dt>Where</dt>
        <dd>{[location, resource.folder].filter(Boolean).join(" / ")}</dd>
        {resource.modified !== undefined && (
          <>
            <dt>Modified</dt>
            <dd>
              <time dateTime={new Date(resource.modified).toISOString()}>
                {new Date(resource.modified).toLocaleString()}
              </time>
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

/** Tells its listener when what an explorer's `pictureOf` or `badgesOf` says may have changed; gives back what stops it. */
export type PresentationChanges = (listener: () => void) => () => void;
const unchanging: PresentationChanges = () => () => {};

/**
 * What `read` says now, read again each time `changes` tells: the part of
 * the page showing it is drawn again, alone. `read` gives a string (or
 * nothing), so the same answer is the same snapshot.
 */
const useTold = (changes: PresentationChanges | undefined, read: () => string | undefined) =>
  useSyncExternalStore(changes ?? unchanging, read, read);

/** A resource's picture as `pictureOf` says it, followed as `changes` tells; `glyph` while it has none. */
export function ResourcePicture<R extends Resource>({
  resource,
  pictureOf,
  changes,
  className,
  alt = "",
  glyph,
}: {
  resource: R;
  pictureOf?: (resource: R) => string | undefined;
  changes?: PresentationChanges;
  className: string;
  alt?: string;
  glyph: ReactNode;
}) {
  const url = useTold(changes, () => pictureOf?.(resource));
  return url ? <img className={className} src={url} alt={alt} /> : glyph;
}

/** A resource's badges as `badgesOf` says them, followed as `changes` tells, each drawn by `badge`. */
export function ResourceBadges<R extends Resource>({
  resource,
  badgesOf,
  changes,
  draw,
}: {
  resource: R;
  badgesOf?: (resource: R) => readonly string[] | undefined;
  changes?: PresentationChanges;
  draw: (words: readonly string[]) => ReactNode;
}) {
  // Joined: the same words are the same snapshot, however often a new array gives them.
  const words = useTold(changes, () => badgesOf?.(resource)?.join("\n") || undefined);
  return words === undefined ? null : draw(words.split("\n"));
}

export function selectionPicture<R extends Resource>(
  resource: R,
  pictureOf?: (resource: R) => string | undefined,
  iconOf?: (resource: R) => ReactNode,
  changes?: PresentationChanges,
) {
  return (
    <ResourcePicture
      resource={resource}
      pictureOf={pictureOf}
      changes={changes}
      className={css.previewPicture}
      alt={resource.name}
      glyph={
        <span className={css.previewGlyph} aria-hidden>
          {iconOf?.(resource) ?? resource.name.slice(0, 1).toUpperCase()}
        </span>
      }
    />
  );
}
