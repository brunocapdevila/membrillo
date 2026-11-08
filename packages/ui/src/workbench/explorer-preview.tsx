/** Selection previews are independent of the editor and of the chosen visualization. */
import type { ReactNode } from "react";
import { useExplorer } from "./explorer-context.ts";
import type { Resource } from "./explorer.ts";
import * as css from "./explorer.css.ts";

export function ExplorerBody({ children }: { children?: ReactNode }) {
  const { view } = useExplorer();
  return (
    <div className={css.body} data-view={view}>
      {children}
    </div>
  );
}

export function ExplorerPreview({ children }: { children?: ReactNode }) {
  const { selection } = useExplorer();
  return (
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

export function selectionPicture<R extends Resource>(
  resource: R,
  pictureOf?: (resource: R) => string | undefined,
  iconOf?: (resource: R) => ReactNode,
) {
  const url = pictureOf?.(resource);
  return url ? (
    <img className={css.previewPicture} src={url} alt={resource.name} />
  ) : (
    <span className={css.previewGlyph} aria-hidden>
      {iconOf?.(resource) ?? resource.name.slice(0, 1).toUpperCase()}
    </span>
  );
}
