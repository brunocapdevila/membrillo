import { useSyncExternalStore, type ReactNode } from "react";
import {
  Button,
  ChevronIcon,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  SearchField,
  Toggle,
  ToggleGroup,
} from "../index.ts";
import { DropZone } from "react-aria-components";
import {
  CloseIcon,
  ColumnsIcon,
  FilterIcon,
  PlacesIcon,
  LocationIcon,
  GridIcon,
  ListIcon,
  TreeIcon,
} from "./icons.tsx";
import {
  back,
  forward,
  canGoBack,
  canGoForward,
  crumbsOf,
  samePlace,
  type Entry,
  type Resource,
  type Place,
  type Travels,
  type ExplorerLocation,
  type ExplorerView,
  type KindChoice,
  type ShelfState,
} from "./explorer.ts";
import type { ExplorerModel, ExplorerViewDefinition } from "./explorer-model.ts";
import { ExplorerEdge, sideKey, usePanelWidth } from "./explorer-edge.tsx";
import * as css from "@membrillo/design/styles/workbench-explorer";
const dragType = "application/x-milundo-resource";
const nameOf = (entry: Entry) => (entry.kind === "folder" ? entry.name : entry.resource.name);
interface ChromeProps<R extends Resource> {
  travels: Travels;
  places: boolean;
  locations: readonly ExplorerLocation[];
  locationsHeading: string;
  place: Place;
  goTo: (place: Place) => void;
  travel: (move: (travels: Travels) => Travels) => void;
  view: string;
  views: readonly ExplorerViewDefinition[];
  setView: (id: string) => void;
  model: ExplorerModel;
  autoFocusFilter: boolean;
  /** The kinds the filter keeps, every kind when none. */
  kinds: readonly string[];
  /** The kinds there are, each with its count and the icon the app gives it. */
  kindChoices: readonly (KindChoice & { icon?: ReactNode })[];
  onKindsChange: (kinds: readonly string[]) => void;
  onMove?: (
    records: readonly R[],
    destination: { location: string; folder: string },
  ) => void | Promise<void>;
  resources: readonly R[];
  canMove: (resource: R) => boolean;
  selection: readonly R[];
  chosenEntry?: Entry<R>;
  order: readonly Entry<R>[];
  onToggleFavorite: (key: string) => void;
  shelf: ShelfState;
  selectionActions?: (selection: readonly R[]) => ReactNode;
  onDelete?: (resource: R) => void;
  onDeleteMany?: (resources: readonly R[]) => void;
  canDelete: (resource: R) => boolean;
  onCancel?: () => void;
  onOpen: (resource: R) => void;
  enter: (entry: Entry<R>) => void;
  openLabel: string;
}
/** A place the sidebar and the places menu go to: the favorites, the recent, a location's top. */
interface PlaceLink {
  key: string;
  place: Place;
  icon: ReactNode;
  label: string;
  count?: number;
}

const placeLinks = (locations: readonly ExplorerLocation[]): PlaceLink[] => [
  { key: "favorites", place: { kind: "favorites" }, icon: "★", label: "Favorites" },
  { key: "recent", place: { kind: "recent" }, icon: "◷", label: "Recent" },
  ...locations.map((location) => ({
    key: `location:${location.id}`,
    place: { kind: "folder" as const, location: location.id, folder: "" },
    icon: <LocationIcon />,
    label: location.label,
    count: location.count,
  })),
];

/** Whether `place` is in a link's place: a location holds every folder in it. */
const holds = (link: PlaceLink, place: Place) =>
  link.place.kind === "folder"
    ? place.kind === "folder" && place.location === link.place.location
    : samePlace(link.place, place);

function Navigation<R extends Resource>(props: ChromeProps<R>) {
  const { travels, places, place, goTo, travel, locations } = props;
  const links = placeLinks(locations);
  const shelfLinks = links.filter((link) => link.place.kind !== "folder");
  const locationLinks = links.filter((link) => link.place.kind === "folder");
  const holding = links.find((link) => holds(link, place));
  const menuPlace = (link: PlaceLink) => (
    <MenuItem key={link.key} id={link.key} textValue={link.label}>
      <span className={css.menuPlaceIcon} aria-hidden>
        {link.icon}
      </span>
      {link.label}
    </MenuItem>
  );
  return (
    <div className={css.navigation}>
      <Button
        size="sm"
        intent="ghost"
        iconOnly
        aria-label="Back"
        isDisabled={!canGoBack(travels)}
        onPress={() => travel(back)}
      >
        ‹
      </Button>
      <Button
        size="sm"
        intent="ghost"
        iconOnly
        aria-label="Forward"
        isDisabled={!canGoForward(travels)}
        onPress={() => travel(forward)}
      >
        ›
      </Button>
      {!places && (
        // The sidebar hidden, its places are a menu: every one still reachable, the current marked.
        <MenuTrigger>
          <Button size="sm" intent="ghost" iconOnly aria-label="Places">
            <PlacesIcon />
          </Button>
          <Popover placement="bottom start">
            <Menu
              aria-label="Places"
              selectionMode="single"
              selectedKeys={holding ? [holding.key] : []}
              onAction={(key) => {
                // The place it is in (a folder of that location, too) goes nowhere.
                const link = links.find((one) => one.key === key);
                if (link && link !== holding) goTo(link.place);
              }}
            >
              {shelfLinks.map(menuPlace)}
              <MenuSection title="Locations">{locationLinks.map(menuPlace)}</MenuSection>
            </Menu>
          </Popover>
        </MenuTrigger>
      )}
    </div>
  );
}
function Breadcrumbs<R extends Resource>(props: ChromeProps<R>) {
  const { locations, place, goTo, onMove, resources, canMove } = props;
  return (
    <>
      {" "}
      <nav className={css.crumbs} aria-label="Path">
        {crumbsOf(place, locations).map((crumb, at, all) => (
          <span key={at} className={css.crumb}>
            {at > 0 && <span className={css.crumbSep}>/</span>}
            <DropZone
              className={css.crumbDrop}
              aria-label={`Move to ${crumb.label}`}
              isDisabled={!onMove || crumb.place.kind !== "folder"}
              getDropOperation={(types) => (types.has(dragType) ? "move" : "cancel")}
              onDrop={async (event) => {
                const destination = crumb.place;
                if (!onMove || destination.kind !== "folder") return;
                const keys = await Promise.all(
                  event.items.flatMap((item) =>
                    item.kind === "text" && item.types.has(dragType)
                      ? [item.getText(dragType)]
                      : [],
                  ),
                );
                const moving = resources.filter(
                  (resource) => keys.includes(resource.key) && canMove(resource),
                );
                if (moving.length) await onMove(moving, destination);
              }}
            >
              <Button
                size="sm"
                intent="ghost"
                aria-current={at === all.length - 1 ? "location" : undefined}
                onPress={() => goTo(crumb.place)}
              >
                {crumb.label}
              </Button>
            </DropZone>
          </span>
        ))}
      </nav>
    </>
  );
}
function ViewPicker<R extends Resource>(props: ChromeProps<R>) {
  const { view, views, setView } = props;
  const current = views.find((item) => item.id === view);
  return (
    <>
      <ToggleGroup
        className={css.viewToggles}
        aria-label="View"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[view]}
        onSelectionChange={(keys) => setView([...keys][0] as ExplorerView)}
      >
        {views.map((item) => {
          const icon = viewIcon(item.id);
          return (
            <Toggle
              key={item.id}
              id={item.id}
              aria-label={item.label}
              iconOnly={icon !== undefined}
            >
              {icon ?? item.label}
            </Toggle>
          );
        })}
      </ToggleGroup>
      {/* The same choice as a menu: a narrow bar shows this one instead (the style's). */}
      <MenuTrigger>
        <Button size="sm" intent="ghost" className={css.viewMenu} aria-label="View">
          {viewIcon(view) ?? current?.label}
          <span className={css.viewMenuChevron} aria-hidden>
            <ChevronIcon />
          </span>
        </Button>
        <Popover placement="bottom end">
          <Menu
            aria-label="View"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[view]}
            onAction={(key) => setView(String(key))}
          >
            {views.map((item) => (
              <MenuItem key={item.id} id={item.id} textValue={item.label}>
                <span className={css.menuPlaceIcon} aria-hidden>
                  {viewIcon(item.id)}
                </span>
                {item.label}
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </MenuTrigger>
    </>
  );
}
function Search<R extends Resource>(props: ChromeProps<R>) {
  const { model, autoFocusFilter } = props;
  // The model's own words, not those drawn: a letter shows as it is typed, what it finds after.
  const filter = useSyncExternalStore(
    model.subscribe,
    () => model.snapshot().filter,
    () => model.snapshot().filter,
  );
  return (
    <>
      <SearchField
        autoFocus={autoFocusFilter}
        className={css.filter}
        aria-label="Filter"
        placeholder="Filter"
        value={filter}
        // Filtering keeps what was chosen: shown again once nothing filters.
        onChange={model.filter}
      />
      <KindFilter {...props} />
    </>
  );
}
/**
 * The kinds the filter keeps: a menu of those there are, several at once, after the field; the
 * chosen ones as chips on a line of their own, each let go by its ×. Of one kind or none, no menu.
 */
function KindFilter<R extends Resource>(props: ChromeProps<R>) {
  const { kinds, kindChoices, onKindsChange } = props;
  if (kindChoices.length < 2 && kinds.length === 0) return null;
  const iconOfKind = (kind: string) => kindChoices.find((choice) => choice.kind === kind)?.icon;
  return (
    <>
      <MenuTrigger>
        <Button
          size="sm"
          intent="ghost"
          iconOnly
          className={css.kindButton}
          aria-label={kinds.length ? `Kinds: ${kinds.join(", ")}` : "Kinds"}
          data-active={kinds.length > 0 || undefined}
        >
          <FilterIcon />
        </Button>
        <Popover placement="bottom end">
          <Menu
            aria-label="Kinds"
            selectionMode="multiple"
            selectedKeys={kinds}
            onSelectionChange={(keys) =>
              onKindsChange(
                keys === "all" ? kindChoices.map((choice) => choice.kind) : [...keys].map(String),
              )
            }
          >
            {kindChoices.map((choice) => (
              <MenuItem key={choice.kind} id={choice.kind} textValue={choice.kind}>
                {choice.icon !== undefined && (
                  <span className={css.menuPlaceIcon} aria-hidden>
                    {choice.icon}
                  </span>
                )}
                {choice.kind}
                <span className={css.kindCount}>{choice.count}</span>
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </MenuTrigger>
      {kinds.length > 0 && (
        <div className={css.kindChips} role="group" aria-label="Kinds kept">
          {kinds.map((kind) => (
            <span key={kind} className={css.kindChip}>
              {iconOfKind(kind) !== undefined && (
                <span className={css.kindChipIcon} aria-hidden>
                  {iconOfKind(kind)}
                </span>
              )}
              {kind}
              <button
                type="button"
                className={css.kindChipRemove}
                aria-label={`Remove ${kind} from the filter`}
                onClick={() => onKindsChange(kinds.filter((one) => one !== kind))}
              >
                <CloseIcon />
              </button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}
const sideLimits = () => [120, 480] as const;

function Sidebar<R extends Resource>(props: ChromeProps<R>) {
  const { places, locations, locationsHeading, place, goTo } = props;
  const [sideWidth, setSideWidth] = usePanelWidth(sideKey);
  const links = placeLinks(locations);
  const shelfLinks = links.filter((link) => link.place.kind !== "folder");
  const locationLinks = links.filter((link) => link.place.kind === "folder");
  const sidePlace = (link: PlaceLink) => (
    <button
      key={link.key}
      type="button"
      className={css.place}
      aria-current={samePlace(place, link.place) || undefined}
      onClick={() => goTo(link.place)}
    >
      <span className={css.placeIcon} aria-hidden>
        {link.icon}
      </span>
      {link.label}
      {link.count !== undefined && <span className={css.placeCount}>{link.count}</span>}
    </button>
  );
  return (
    places && (
      <>
        <nav className={css.side} aria-label="Places">
          {shelfLinks.map(sidePlace)}
          {locationsHeading ? (
            <div className={css.sideHeading}>{locationsHeading}</div>
          ) : (
            <hr className={css.sideRule} />
          )}
          {locationLinks.map(sidePlace)}
        </nav>
        <ExplorerEdge
          label="Width of the sidebar"
          className={css.sideEdge}
          width={sideWidth}
          onResize={setSideWidth}
          limits={sideLimits}
        />
      </>
    )
  );
}
function Footer<R extends Resource>(props: ChromeProps<R>) {
  const {
    selection,
    chosenEntry,
    order,
    onToggleFavorite,
    shelf,
    selectionActions,
    onDelete,
    onDeleteMany,
    canDelete,
    onCancel,
    onOpen,
    enter,
    openLabel,
  } = props;
  return (
    <div className={css.foot}>
      <span className={`${css.name} ${css.muted} ${css.footName}`}>
        {selection.length > 1
          ? `${selection.length} selected`
          : chosenEntry
            ? nameOf(chosenEntry as Entry<R>)
            : `${order.length} item${order.length === 1 ? "" : "s"}`}
      </span>
      {chosenEntry?.kind === "resource" && (
        <Button
          size="sm"
          intent="ghost"
          aria-pressed={shelf.favorites.includes(chosenEntry.resource.key)}
          onPress={() => onToggleFavorite(chosenEntry.resource.key)}
        >
          {shelf.favorites.includes(chosenEntry.resource.key) ? "★ Starred" : "☆ Star"}
        </Button>
      )}
      {selectionActions?.(selection)}
      {(onDelete || onDeleteMany) && selection.some(canDelete) && (
        <Button
          size="sm"
          intent="ghost"
          onPress={() => {
            const targets = selection.filter(canDelete);
            if (onDeleteMany) onDeleteMany(targets);
            else targets.forEach((resource) => onDelete?.(resource));
          }}
        >
          Delete
        </Button>
      )}
      {onCancel && (
        <Button size="sm" intent="ghost" onPress={onCancel}>
          Cancel
        </Button>
      )}
      <Button
        size="sm"
        intent="primary"
        isDisabled={!chosenEntry}
        onPress={() => {
          if (selection.length > 1) selection.forEach(onOpen);
          else if (chosenEntry) enter(chosenEntry as Entry<R>);
        }}
      >
        {chosenEntry?.kind === "folder" ? "Go in" : openLabel}
      </Button>
    </div>
  );
}
function viewIcon(id: string) {
  if (id === "grid") return <GridIcon />;
  if (id === "list") return <ListIcon />;
  if (id === "tree") return <TreeIcon />;
  if (id === "columns") return <ColumnsIcon />;
  return undefined;
}
export function renderExplorerChrome<R extends Resource>(props: ChromeProps<R>) {
  return {
    navigation: <Navigation {...props} />,
    breadcrumbs: <Breadcrumbs {...props} />,
    viewPicker: <ViewPicker {...props} />,
    search: <Search {...props} />,
    places: <Sidebar {...props} />,
    footer: <Footer {...props} />,
  };
}
