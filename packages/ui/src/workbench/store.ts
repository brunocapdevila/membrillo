/**
 * A value outside React that components subscribe to (windows, a drag in progress): the
 * workspace's `stores`, kept under these names for the workbench's users.
 */
export { createStore, type Store } from "stores";
export { useStore } from "stores/react";
