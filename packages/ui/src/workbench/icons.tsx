import { ChevronIcon } from "../index.ts";
import type { ReactNode, SVGProps } from "react";
import { iconStroke } from "../icons/stroke.ts";

/**
 * The workbench's icons: drawn in the text's colour at the font's size, so
 * they line up with one another and with text, in every theme. Text glyphs
 * (▦ ☰ ⊢ 📁) came from whatever font had them, each its own size and baseline.
 */
function Icon({ children, ...props }: { children: ReactNode } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconStroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ display: "block", flex: "none" }}
      {...props}
    >
      {children}
    </svg>
  );
}

/** Four tiles. */
export const GridIcon = () => (
  <Icon>
    <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
    <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
    <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
    <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
  </Icon>
);

/** Rows. */
export const ListIcon = () => (
  <Icon>
    <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
  </Icon>
);

/** A row and its children, indented. */
export const TreeIcon = () => (
  <Icon>
    <path d="M2.5 3.5h5M5 3.5v8.5h3.5M5 8h3.5M10.5 8h3M10.5 12h3" />
  </Icon>
);

/** A sidebar beside its content: the places. */
export const PlacesIcon = () => (
  <Icon>
    <rect x="2" y="3" width="12" height="10" rx="1.5" />
    <path d="M6 3v10" />
  </Icon>
);

/** A drive: a location. */
export const LocationIcon = () => (
  <Icon>
    <rect x="2" y="4" width="12" height="8" rx="1.5" />
    <path d="M2 9h12" />
    <circle cx="11.5" cy="10.5" r="0.4" fill="currentColor" />
  </Icon>
);

/** A fold's chevron (@membrillo/ui's, as its trees draw it): turned down in place when open. */
export const FoldChevron = ({ open }: { open: boolean }) => (
  <ChevronIcon style={{ display: "block", transform: open ? "rotate(90deg)" : undefined }} />
);

/** A folder: closed, or open. */
export function FolderIcon({ open }: { open: boolean }) {
  return (
    <Icon viewBox="0 0 16 14" width="1.15em">
      {open ? (
        <>
          <path d="M1.5 11.5v-8a1 1 0 0 1 1-1H6L7.5 4h5a1 1 0 0 1 1 1v1.5" />
          <path
            d="M1.5 11.5 3.4 7.1a1 1 0 0 1 .9-.6h10.1a.6.6 0 0 1 .55.83l-1.8 4.5a1 1 0 0 1-.93.67H2.5a1 1 0 0 1-1-1Z"
            fill="currentColor"
            fillOpacity="0.15"
          />
        </>
      ) : (
        <path
          d="M1.5 3.5v8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H7.5L6 2.5H2.5a1 1 0 0 0-1 1Z"
          fill="currentColor"
          fillOpacity="0.15"
        />
      )}
    </Icon>
  );
}

/** Corners drawn out to the edges: a group made the whole dock. */
export const MaximizeIcon = () => (
  <Icon>
    <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
  </Icon>
);

/** Corners drawn back in: the dock's other groups again. */
export const RestoreIcon = () => (
  <Icon>
    <path d="M13 7H9V3M3 9h4v4M9 7l4.5-4.5M7 9l-4.5 4.5" />
  </Icon>
);

/** An error: a cross in a circle, as a browser's console marks one. */
export const ErrorIcon = () => (
  <Icon>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M6 6l4 4M10 6l-4 4" />
  </Icon>
);
