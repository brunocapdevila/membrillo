import { ChevronIcon } from "../index.ts";
import { Icon, lucide } from "../icons/icon.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";

/** Four tiles. */
export const GridIcon = lucide("layout-grid");

/** Rows. */
export const ListIcon = lucide("list");

/** A row and its children, indented. */
export const TreeIcon = lucide("list-tree");

/** Columns side by side: a folder's children beside it. */
export const ColumnsIcon = lucide("columns-3");

/** A sidebar beside its content: the places. */
export const PlacesIcon = lucide("panel-left");

/** A funnel: the kinds the filter keeps. */
export const FilterIcon = lucide("funnel");

/** A cross: a chip let go. */
export const CloseIcon = lucide("x");

/** A drive: a location. */
export const LocationIcon = lucide("hard-drive");

/** A fold's chevron (@membrillo/ui's, as its trees draw it): turned down in place when open. */
export const FoldChevron = ({ open }: { open: boolean }) => (
  <ChevronIcon style={{ display: "block", transform: open ? "rotate(90deg)" : undefined }} />
);

/** A folder: closed, or open. */
export function FolderIcon({ open }: { open: boolean }) {
  return <Icon nodes={lucideNodes[open ? "folder-open" : "folder"]} data-icon="folder" />;
}

/** Corners drawn out to the edges: a group made the whole dock. */
export const MaximizeIcon = lucide("maximize-2");

/** Corners drawn back in: the dock's other groups again. */
export const RestoreIcon = lucide("minimize-2");

/** A line: a group folded to a strip. */
export const MinimizeIcon = lucide("minus");

/** A strip opened again. */
export const OpenIcon = lucide("plus");

/** An error: a cross in a circle, as a browser's console marks one. */
export const ErrorIcon = lucide("circle-x");
