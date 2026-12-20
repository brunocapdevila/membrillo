import { Example, Page } from "../page.tsx";
import { AssetsPanel } from "../workbench/workbench-assets.tsx";
import * as css from "../workbench/workbench-demo.css.ts";
import { WorkbenchDemo } from "../workbench/workbench-demo.tsx";
import { SceneInspector, SceneViewport } from "../workbench/workbench-scene.tsx";

export function EditorPage() {
  return (
    <Page
      title="An editor"
      lead={
        <>
          <code>@membrillo/ui/workbench</code> is an editor's shell: a menu bar, a command palette
          and shortcuts over your app's commands, dockable panels and floating windows. Everything
          below is membrillo; the scene, the commands and the layout are the app's.
        </>
      }
    >
      <Example
        title="A scene editor"
        note="Drag a tab to another group or an edge; drop it on nothing to float it. ⇧⌘P lists every command; View ▸ Layouts switches between three and saves your own. A group's header ends in its minimise and maximise; held over its maximise, Shift makes it its column's, Alt its row's. The layout is kept between visits."
        layout="fill"
      >
        <div className={css.frame}>
          <WorkbenchDemo />
        </div>
      </Example>
    </Page>
  );
}

export function ExplorerPage() {
  return (
    <Page
      title="Resource explorer"
      lead="An app's files, assets or documents: a tree, a list, a grid or columns, with search, favourites and drag and drop. The resources and what is chosen are the app's."
    >
      <Example
        title="Assets in a panel"
        note="Switch views in its bar; type to filter; Reveal opens the folders down to an asset."
        layout="fill"
      >
        <div className={css.part}>
          <AssetsPanel />
        </div>
      </Example>
    </Page>
  );
}

export function InspectorPage() {
  return (
    <Page
      title="Viewport and inspector"
      lead="A pan-and-zoom viewport and an inspector drawn from a schema. Select several objects: values they share show, those that differ are mixed until edited."
    >
      <Example
        title="One scene, two views"
        note="Click an object, Shift-click to add one; scroll to pan, ⌘-scroll to zoom, F to fit. Drag a number's label to scrub it."
        layout="fill"
      >
        <div className={css.pair}>
          <div className={css.part}>
            <SceneViewport />
          </div>
          <div className={css.part}>
            <SceneInspector />
          </div>
        </div>
      </Example>
    </Page>
  );
}
