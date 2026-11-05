/**
 * Loading theme classes on demand, apart from how each stylesheet arrives:
 * `presets/lazy` gives it the presets' dynamic imports.
 */

/** A theme's stylesheet module: its class as the default export. */
export type ThemeLoaders<Name extends string> = Record<Name, () => Promise<{ default: string }>>;

/** What a theme goes on: a root element, or anything with its class list. */
export interface ThemeRoot {
  classList: Pick<DOMTokenList, "add" | "remove">;
}

export function createThemeLoader<Name extends string>(loaders: ThemeLoaders<Name>) {
  const loading = new Map<Name, Promise<string>>();
  /** Every class loaded so far: the ones a root can be wearing. */
  const loaded = new Set<string>();
  /** Each root's latest request, so an earlier one finishing late changes nothing. */
  const latest = new WeakMap<ThemeRoot, object>();

  function load(name: Name): Promise<string> {
    const known = loading.get(name);
    if (known) return known;
    const promise = loaders[name]().then(({ default: className }) => {
      loaded.add(className);
      return className;
    });
    loading.set(name, promise);
    // A failed load is tried again next time.
    promise.catch(() => loading.delete(name));
    return promise;
  }

  /** Resolves true once `name` is on `root`, false when a later call took its place. */
  async function apply(root: ThemeRoot, name: Name | "stock"): Promise<boolean> {
    const request = {};
    latest.set(root, request);
    const className = name === "stock" ? undefined : await load(name);
    if (latest.get(root) !== request) return false;
    root.classList.remove(...loaded);
    if (className) root.classList.add(className);
    return true;
  }

  return { names: Object.keys(loaders) as Name[], load, apply };
}
