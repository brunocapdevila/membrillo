import { colorMode, density, structure } from "@membrillo/design/theme";
import {
  ComfortableDensityIcon,
  CompactDensityIcon,
  DarkModeIcon,
  LightModeIcon,
  Link,
  NavigationTree,
  NavigationTreeItem,
  Option,
  RegularDensityIcon,
  RouterProvider,
  Select,
  SystemModeIcon,
  Toasts,
  Toggle,
  ToggleGroup,
} from "@membrillo/ui";
import { useEffect, useState, type ComponentType } from "react";
import * as css from "./app.css.ts";
import {
  ButtonsPage,
  LayoutPage,
  MenusPage,
  NavigationPage,
  OverlaysPage,
} from "./pages/components.tsx";
import {
  ChoicesPage,
  CollectionsPage,
  ColourPickersPage,
  DatesPage,
  FeedbackPage,
  NumbersPage,
  TextFieldsPage,
} from "./pages/components-more.tsx";
import { ColourPage, ElevationPage, SpaceAndTypePage, SurfacesPage } from "./pages/foundations.tsx";
import { OverviewPage } from "./pages/overview.tsx";
import { EditorPage, ExplorerPage, InspectorPage } from "./pages/workbench.tsx";
import {
  ThemeEditor,
  applyEdits,
  baseTitle,
  bases,
  loadEdits,
  saveEdits,
  startFrom,
  type Base,
} from "./theme-editor.tsx";

/** The pages by group, as the sidebar lists them; a page's route is `/<id>`. */
const groups: {
  id: string;
  title: string;
  pages: [id: string, title: string, page: ComponentType][];
}[] = [
  {
    id: "foundations",
    title: "Foundations",
    pages: [
      ["colour", "Colour", ColourPage],
      ["surfaces", "Surfaces and corners", SurfacesPage],
      ["elevation", "Elevation", ElevationPage],
      ["space-and-type", "Space and type", SpaceAndTypePage],
    ],
  },
  {
    id: "components",
    title: "Components",
    pages: [
      ["buttons", "Buttons", ButtonsPage],
      ["menus", "Menus", MenusPage],
      ["text-fields", "Text fields", TextFieldsPage],
      ["numbers", "Numbers", NumbersPage],
      ["choices", "Choices", ChoicesPage],
      ["colour-pickers", "Colour pickers", ColourPickersPage],
      ["dates", "Dates and times", DatesPage],
      ["collections", "Collections", CollectionsPage],
      ["navigation", "Navigation", NavigationPage],
      ["layout", "Layout", LayoutPage],
      ["feedback", "Feedback", FeedbackPage],
      ["overlays", "Overlays", OverlaysPage],
    ],
  },
  {
    id: "workbench",
    title: "Workbench",
    pages: [
      ["editor", "An editor", EditorPage],
      ["explorer", "Resource explorer", ExplorerPage],
      ["viewport", "Viewport and inspector", InspectorPage],
    ],
  },
];

const pages = new Map<string, ComponentType>(
  groups.flatMap((group) => group.pages.map(([id, , page]) => [`/${id}`, page] as const)),
);

const routeOf = () => {
  const route = location.hash.slice(1);
  return pages.has(route) ? route : "/";
};

const modes = { system: colorMode.system, light: colorMode.light, dark: colorMode.dark };
const densities = {
  compact: density.compact,
  regular: density.regular,
  comfortable: density.comfortable,
};
type Mode = keyof typeof modes;
type Density = keyof typeof densities;
/** How regions part: rounded tiles on a ground, or flat panels between lines. */
type Structure = keyof typeof structure;

const appearanceKey = "membrillo-showcase-appearance";

function loadAppearance(): { mode: Mode; density: Density; structure: Structure } {
  try {
    const saved = JSON.parse(localStorage.getItem(appearanceKey) ?? "{}") as {
      mode?: Mode;
      density?: Density;
      structure?: Structure;
    };
    return {
      mode: saved.mode && saved.mode in modes ? saved.mode : "system",
      density: saved.density && saved.density in densities ? saved.density : "regular",
      structure: saved.structure && saved.structure in structure ? saved.structure : "tiles",
    };
  } catch {
    return { mode: "system", density: "regular", structure: "tiles" };
  }
}

/** The one key of a single-selection group, or undefined when it was emptied. */
const only = (keys: "all" | Set<unknown>) =>
  keys === "all" ? undefined : ([...keys][0] as string | undefined);

export function App() {
  const [route, setRoute] = useState(routeOf);
  const [appearance, setAppearance] = useState(loadAppearance);
  const [edits, setEdits] = useState(loadEdits);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const follow = () => {
      setRoute(routeOf());
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  useEffect(() => {
    document.documentElement.className = `${modes[appearance.mode]} ${densities[appearance.density]} ${structure[appearance.structure]}`;
    localStorage.setItem(appearanceKey, JSON.stringify(appearance));
  }, [appearance]);

  useEffect(() => {
    applyEdits(edits);
    saveEdits(edits);
  }, [edits]);

  const Current = pages.get(route);

  return (
    <RouterProvider navigate={(path) => (location.hash = path)} useHref={(path) => `#${path}`}>
      <header className={css.header}>
        <a className={css.brand} href="#/">
          membrillo <span className={css.version}>0.1</span>
        </a>
        <div className={css.headerControls}>
          <Select
            aria-label="Theme"
            className={css.themePicker}
            selectedKey={edits.base}
            onSelectionChange={(key) => setEdits(startFrom(key as Base))}
          >
            {bases.map((name) => (
              <Option key={name} id={name}>
                {baseTitle(name)}
              </Option>
            ))}
          </Select>
          <ToggleGroup
            aria-label="Colour mode"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[appearance.mode]}
            onSelectionChange={(keys) => {
              const mode = only(keys) as Mode | undefined;
              if (mode) setAppearance({ ...appearance, mode });
            }}
          >
            <Toggle id="system" iconOnly aria-label="System">
              <SystemModeIcon />
            </Toggle>
            <Toggle id="light" iconOnly aria-label="Light">
              <LightModeIcon />
            </Toggle>
            <Toggle id="dark" iconOnly aria-label="Dark">
              <DarkModeIcon />
            </Toggle>
          </ToggleGroup>
          <ToggleGroup
            aria-label="Density"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[appearance.density]}
            onSelectionChange={(keys) => {
              const next = only(keys) as Density | undefined;
              if (next) setAppearance({ ...appearance, density: next });
            }}
          >
            <Toggle id="compact" iconOnly aria-label="Compact">
              <CompactDensityIcon />
            </Toggle>
            <Toggle id="regular" iconOnly aria-label="Regular">
              <RegularDensityIcon />
            </Toggle>
            <Toggle id="comfortable" iconOnly aria-label="Comfortable">
              <ComfortableDensityIcon />
            </Toggle>
          </ToggleGroup>
          <ToggleGroup
            aria-label="Structure"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[appearance.structure]}
            onSelectionChange={(keys) => {
              const next = only(keys) as Structure | undefined;
              if (next) setAppearance({ ...appearance, structure: next });
            }}
          >
            <Toggle id="tiles">Tiles</Toggle>
            <Toggle id="lines">Lines</Toggle>
          </ToggleGroup>
          <Toggle isSelected={editing} onChange={setEditing}>
            Customize
          </Toggle>
          <Link href="https://github.com/brunocapdevila/membrillo" target="_blank" rel="noopener">
            GitHub
          </Link>
        </div>
      </header>
      <div className={css.frame} data-editing={editing || undefined}>
        <nav className={css.sidebar} aria-label="Pages">
          <NavigationTree
            aria-label="Pages"
            selectedRoute={route}
            defaultExpandedKeys={groups.map((group) => group.id)}
          >
            <NavigationTreeItem id="overview" title="Overview" href="/" />
            {groups.map((group) => (
              <NavigationTreeItem key={group.id} id={group.id} title={group.title}>
                {group.pages.map(([id, title]) => (
                  <NavigationTreeItem key={id} id={id} title={title} href={`/${id}`} />
                ))}
              </NavigationTreeItem>
            ))}
          </NavigationTree>
        </nav>
        <main className={css.main}>
          <div className={css.content}>
            {Current ? <Current /> : <OverviewPage onCustomize={() => setEditing(true)} />}
          </div>
        </main>
        {editing && (
          <aside className={css.editorPane} aria-label="Customize the theme">
            <ThemeEditor edits={edits} onChange={setEdits} />
          </aside>
        )}
      </div>
      <Toasts />
    </RouterProvider>
  );
}
