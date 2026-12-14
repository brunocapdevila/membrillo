import { Tree, TreeItem } from "@membrillo/ui";
import { Inspector, Viewport, type Property } from "@membrillo/ui/workbench";
import { useSyncExternalStore } from "react";
import * as css from "./workbench-demo.css.ts";

/**
 * The demo's scene: objects one store holds, which the tree selects, the
 * viewport draws and selects, and the inspector edits, all at once.
 */

interface SceneObject extends Record<string, unknown> {
  id: string;
  name: string;
  visible: boolean;
  /** x, y on the ground; z its height, which the viewport, from above, does not show. */
  position: number[];
  size: number[];
  rotation: number;
  material: string;
  tint: string;
}

const objects: SceneObject[] = [
  {
    id: "grass",
    name: "Grass",
    visible: true,
    position: [0, 0, 0],
    size: [320, 200],
    rotation: 0,
    material: "grass",
    tint: "#5f9e4a",
  },
  {
    id: "river",
    name: "River",
    visible: true,
    position: [60, 80, -2],
    size: [220, 48],
    rotation: 0,
    material: "water",
    tint: "#2b8ac6",
  },
  {
    id: "rocks",
    name: "Rocks",
    visible: true,
    position: [220, 20, 1],
    size: [80, 56],
    rotation: 15,
    material: "stone",
    tint: "#8a8f98",
  },
  {
    id: "camera",
    name: "Camera",
    visible: true,
    position: [-80, 150, 40],
    size: [40, 28],
    rotation: 30,
    material: "none",
    tint: "#d9a441",
  },
  {
    id: "sun",
    name: "Sun",
    visible: true,
    position: [340, -70, 300],
    size: [36, 36],
    rotation: 0,
    material: "none",
    tint: "#f3c64b",
  },
];

interface Scene {
  objects: SceneObject[];
  selected: Set<string>;
}

/** The scene, outside React: each panel is drawn on its own by the dock, and all of them read it. */
const scene = (() => {
  let state: Scene = { objects, selected: new Set(["river"]) };
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next: (state: Scene) => Scene) {
      state = next(state);
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
})();

const useScene = () => useSyncExternalStore(scene.subscribe, scene.get, scene.get);

const select = (ids: Iterable<string>) =>
  scene.set((state) => ({
    ...state,
    selected: new Set([...ids].filter((id) => state.objects.some((o) => o.id === id))),
  }));

export function SceneTree() {
  const { selected } = useScene();
  return (
    <Tree
      aria-label="Scene"
      defaultExpandedKeys={["world", "terrain", "lights"]}
      selectionMode="multiple"
      selectedKeys={selected}
      onSelectionChange={(keys) =>
        select(keys === "all" ? objects.map((o) => o.id) : Array.from(keys, String))
      }
    >
      <TreeItem id="world" title="World">
        <TreeItem id="terrain" title="Terrain">
          <TreeItem id="grass" title="Grass" />
          <TreeItem id="river" title="River" />
          <TreeItem id="rocks" title="Rocks" />
        </TreeItem>
        <TreeItem id="camera" title="Camera" />
        <TreeItem id="lights" title="Lights">
          <TreeItem id="sun" title="Sun" />
        </TreeItem>
      </TreeItem>
    </Tree>
  );
}

/** The scene from above: click an object to select it, Shift-click to add it. */
export function SceneViewport() {
  const { objects: all, selected } = useScene();
  const shown = all.filter((o) => o.visible);
  const xs = shown.flatMap((o) => [o.position[0]!, o.position[0]! + o.size[0]!]);
  const ys = shown.flatMap((o) => [o.position[1]!, o.position[1]! + o.size[1]!]);
  const bounds = shown.length
    ? {
        x: Math.min(...xs),
        y: Math.min(...ys),
        width: Math.max(...xs) - Math.min(...xs),
        height: Math.max(...ys) - Math.min(...ys),
      }
    : undefined;
  return (
    <Viewport
      aria-label="Scene viewport"
      bounds={bounds}
      defaultView={{ x: 120, y: 110, zoom: 1 }}
      overlay={
        <span className={css.viewportLabel}>Top · scroll to pan, ⌘-scroll to zoom, F to fit</span>
      }
    >
      {shown.map((object) => (
        <div
          key={object.id}
          className={css.sceneObject}
          data-selected={selected.has(object.id) || undefined}
          style={{
            left: object.position[0],
            top: object.position[1],
            width: object.size[0],
            height: object.size[1],
            background: `color-mix(in oklch, ${object.tint} 70%, transparent)`,
            transform: `rotate(${object.rotation}deg)`,
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.stopPropagation();
            select(event.shiftKey ? [...selected, object.id] : [object.id]);
          }}
        >
          {object.name}
        </div>
      ))}
    </Viewport>
  );
}

const schema: Property[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "visible", label: "Visible", kind: "boolean" },
  { key: "position", label: "Position", kind: "vector", step: 1, group: "Transform" },
  { key: "size", label: "Size", kind: "vector", axes: ["W", "H"], step: 1, group: "Transform" },
  { key: "rotation", label: "Rotation", kind: "number", min: 0, max: 360, group: "Transform" },
  {
    key: "material",
    label: "Material",
    kind: "select",
    group: "Look",
    options: [
      { id: "grass", label: "Grass" },
      { id: "water", label: "Water" },
      { id: "stone", label: "Stone" },
      { id: "none", label: "None" },
    ],
  },
  { key: "tint", label: "Tint", kind: "color", group: "Look" },
];

/** The selection's properties: shared values shown, differing ones mixed until edited. */
export function SceneInspector() {
  const { objects: all, selected } = useScene();
  return (
    <Inspector
      schema={schema}
      objects={all.filter((o) => selected.has(o.id))}
      empty="Select something in the scene or the viewport."
      onChange={(key, update) =>
        scene.set((state) => ({
          ...state,
          objects: state.objects.map((o) =>
            state.selected.has(o.id) ? { ...o, [key]: update(o[key]) } : o,
          ),
        }))
      }
    />
  );
}
