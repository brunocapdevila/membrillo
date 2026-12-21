import { Button } from "@membrillo/ui";
import {
  ResourceExplorer,
  type ExplorerView,
  type Resource,
  type ShelfState,
} from "@membrillo/ui/workbench";
import { useState } from "react";
import * as css from "./workbench-demo.css.ts";

/** The scene's assets, in folders: what the Assets panel browses. */
const assets: Resource[] = [
  {
    key: "grass",
    name: "grass.material",
    location: "project",
    folder: "materials/terrain",
    kind: "Material",
  },
  {
    key: "river",
    name: "river.material",
    location: "project",
    folder: "materials/water",
    kind: "Material",
  },
  {
    key: "rocks",
    name: "rocks.material",
    location: "project",
    folder: "materials/terrain",
    kind: "Material",
  },
  { key: "sun", name: "sun.light", location: "project", folder: "lights", kind: "Light" },
  { key: "forest", name: "forest.scene", location: "project", folder: "", kind: "Scene" },
  // Carried by the scene: shown under it, behind its chevron.
  {
    key: "forest#light",
    name: "baked light",
    location: "project",
    folder: "",
    kind: "Baked light",
    within: "forest",
  },
  { key: "mix", name: "mix.shader", location: "project", folder: "shaders", kind: "Shader" },
];

const locations = [{ id: "project", label: "Project" }];

/**
 * The resource explorer in a dock panel: it fills the panel, without its
 * sidebar of places; the bar above it shows what is chosen, and Reveal
 * chooses an asset deep in a folder for it, unfolding the tree down to it.
 */
export function AssetsPanel() {
  const [shelf, setShelf] = useState<ShelfState>({ favorites: [], recent: [] });
  const [view, setView] = useState<ExplorerView>("tree");
  const [chosen, setChosen] = useState<string>();
  const [selected, setSelected] = useState<string>();
  return (
    <div className={css.assets}>
      <div className={css.assetsBar}>
        <span>chosen: {chosen ?? "nothing"}</span>
        <Button
          size="xs"
          intent="ghost"
          onPress={() => {
            setSelected("river");
            setChosen("river.material");
          }}
        >
          Reveal river.material
        </Button>
      </div>
      <ResourceExplorer
        fill
        places={false}
        resources={assets}
        locations={locations}
        shelf={shelf}
        onToggleFavorite={(key) =>
          setShelf((last) => ({
            ...last,
            favorites: last.favorites.includes(key)
              ? last.favorites.filter((one) => one !== key)
              : [...last.favorites, key],
          }))
        }
        onOpen={(resource) => setChosen(`${resource.name} (opened)`)}
        onChoose={(resource) => {
          // `selected` is controlled: the hand choice echoed back (none included).
          setSelected(resource?.key);
          setChosen(resource?.name);
        }}
        selected={selected}
        view={view}
        onViewChange={setView}
      />
    </div>
  );
}
