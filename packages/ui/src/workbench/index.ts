export { CommandPalette } from "./command-palette.tsx";
export {
  createCommandRegistry,
  formatKeybinding,
  parseKeybinding,
  type Command,
  type CommandRegistry,
  type Platform,
} from "./commands.ts";
export {
  activate,
  addPanel,
  floatPanel,
  groupOf,
  groupsOf,
  movePanel,
  panelsOf,
  removePanel,
  split,
  tabs,
  type DockNode,
  type Layout,
  type Split,
  type TabGroup,
  type Zone,
} from "./dock.ts";
export { DockView, type DockViewProps, type PanelSpec } from "./dock-view.tsx";
export {
  CommandsProvider,
  detectPlatform,
  useCommand,
  useCommandRegistry,
  useCommands,
  useKeybindingLabel,
} from "./keyboard.tsx";
export { MenuBar, type MenuEntry, type MenuSpec } from "./menu-bar.tsx";
export { ActivityBar, StatusBar, Workbench, type Activity, type WorkbenchProps } from "./shell.tsx";
export { createStore, useStore, type Store } from "./store.ts";
export { Window, type WindowProps } from "./window.tsx";
export {
  WindowLayer,
  createWindowStore,
  open as openWindowIn,
  type WindowStore,
} from "./window-layer.tsx";
export type { Rect, WindowState } from "./windows.ts";
