import { describe, expect, it, vi } from "vite-plus/test";
import { createExplorerModel } from "../../src/workbench/explorer-model.ts";
import type { ExplorerSession, Place, Resource } from "../../src/workbench/explorer.ts";

const root: Place = { kind: "folder", location: "assets", folder: "" };
const child: Place = { ...root, folder: "Sounds" };
const record = (key: string): Resource => ({
  key,
  name: key,
  location: "assets",
  folder: "Sounds",
});

describe("the observable explorer", () => {
  it("has stable immutable snapshots and independent subscriptions", () => {
    const model = createExplorerModel();
    const before = model.snapshot();
    expect(before.place).toEqual({ kind: "favorites" });
    expect(model.snapshot()).toBe(before);
    expect(Object.isFrozen(before)).toBe(true);
    expect(Object.isFrozen(before.travels.places[0])).toBe(true);
    const notice = vi.fn();
    const stop = model.subscribe(notice);
    model.update({ filter: "" });
    expect(notice).not.toHaveBeenCalled();
    model.choose("one");
    expect(model.snapshot()).toMatchObject({ chosen: "one", reveal: "one", selection: ["one"] });
    expect(model.snapshot().travels).toBe(before.travels);
    expect(model.snapshot().place).toBe(before.place);
    expect(model.snapshot().expanded).toBe(before.expanded);
    expect(model.snapshot().views).toBe(before.views);
    expect(model.snapshot().viewState).toBe(before.viewState);
    expect(before.chosen).toBeUndefined();
    stop();
    model.choose(undefined);
    expect(notice).toHaveBeenCalledTimes(1);
    expect(model.snapshot().selection).toEqual([]);
  });

  it("owns navigation history, filter, expansion and selection without DOM or storage", () => {
    const model = createExplorerModel({ start: root });
    const before = model.snapshot();
    model.back();
    model.forward();
    model.goTo(root);
    expect(model.snapshot()).toBe(before);
    model.update({
      chosen: "one",
      selection: ["one", "two"],
      expanded: ["folder:assets/Sounds"],
      scrollTop: 120,
    });
    model.filter("loop");
    // What was chosen stays chosen while it filters, shown again once nothing does.
    expect(model.snapshot()).toMatchObject({
      filter: "loop",
      chosen: "one",
      selection: ["one", "two"],
      scrollTop: 0,
    });
    model.filterKinds(["Sound"]);
    expect(model.snapshot()).toMatchObject({ filter: "loop", kinds: ["Sound"], chosen: "one" });
    model.goTo(child);
    // The words were a search of the place left; the kinds stay, a standing choice.
    expect(model.snapshot()).toMatchObject({ place: child, filter: "", kinds: ["Sound"] });
    model.back();
    expect(model.snapshot().place).toEqual(root);
    model.forward();
    expect(model.snapshot().place).toEqual(child);
    model.back();
    model.goTo({ kind: "recent" });
    model.forward();
    expect(model.snapshot().place).toEqual({ kind: "recent" });
    expect(model.snapshot().expanded).toEqual(["folder:assets/Sounds"]);
  });

  it("restores legacy and extended sessions and preserves them when switching visualization", () => {
    const session: ExplorerSession = {
      place: child,
      view: "custom",
      chosen: "one",
      filter: "sound",
      expanded: ["Sounds"],
      scrollTop: 42,
    };
    const legacy = createExplorerModel({ resume: session });
    expect(legacy.snapshot()).toMatchObject({ ...session, selection: ["one"] });
    const detail = { x: 10, values: [1, null] };
    const model = createExplorerModel({
      resume: {
        ...session,
        selection: ["one", "two"],
        viewState: { custom: { version: 3, value: detail } },
      },
    });
    model.setView("columns");
    detail.x = 99;
    expect(Object.isFrozen(model.snapshot().viewState?.custom?.value)).toBe(true);
    expect(model.snapshot()).toMatchObject({
      ...session,
      view: "columns",
      selection: ["one", "two"],
      viewState: { custom: { version: 3, value: { x: 10 } } },
    });
    session.expanded.push("mutation");
    expect(legacy.snapshot().expanded).toEqual(["Sounds"]);
    const beforeReset = model.snapshot();
    model.update({ viewState: undefined });
    expect(model.snapshot().viewState).toEqual({});
    expect(beforeReset.viewState?.custom?.value).toMatchObject({ x: 10 });
  });

  it("registers arbitrary views through wrappers and tolerates StrictMode cleanup", async () => {
    const model = createExplorerModel();
    const grid = model.registerView({ id: "grid", label: "Grid" });
    const definition = { id: "custom-columns", label: "My columns" };
    const columns = model.registerView(definition);
    definition.id = "mutated";
    definition.label = "Changed externally";
    expect(model.snapshot().views.at(-1)).toEqual({ id: "custom-columns", label: "My columns" });
    const duplicate = model.registerView({ id: "custom-columns", label: "My columns" });
    model.setView("custom-columns");
    model.setView("unregistered");
    expect(model.snapshot().view).toBe("custom-columns");
    columns();
    columns();
    expect(model.snapshot().views.map((view) => view.id)).toEqual(["grid", "custom-columns"]);
    duplicate();
    const remount = model.registerView({ id: "custom-columns", label: "My columns" });
    await Promise.resolve();
    expect(model.snapshot().view).toBe("custom-columns");
    remount();
    await Promise.resolve();
    expect(model.snapshot().view).toBe("grid");
    grid();
    await Promise.resolve();
    expect(model.snapshot().views).toEqual([]);
  });

  it("falls back from unavailable saved views without losing the rest of a session", () => {
    const model = createExplorerModel({
      resume: { place: child, view: "uninstalled", filter: "sound", expanded: [], scrollTop: 4 },
    });
    model.reconcileViews();
    expect(model.snapshot().view).toBe("uninstalled");
    model.registerView({ id: "list", label: "List" });
    model.reconcileViews();
    expect(model.snapshot()).toMatchObject({
      place: child,
      view: "list",
      filter: "sound",
      scrollTop: 4,
    });
  });

  it("drops deleted resources but retains renamed/moved assets and pending restored ids", () => {
    const model = createExplorerModel();
    model.choose("late");
    model.resources([]);
    expect(model.snapshot().chosen).toBe("late");
    model.resources([record("one"), record("two"), record("late")]);
    model.update({ chosen: "one", selection: ["one", "two"] });
    model.resources([{ ...record("one"), name: "Renamed", folder: "Elsewhere" }]);
    expect(model.snapshot()).toMatchObject({ chosen: "one", selection: ["one"] });
    model.resources([]);
    expect(model.snapshot()).toMatchObject({ chosen: undefined, selection: [] });
  });

  it("notes a scroll telling no one: the page shows it already; the next snapshot has it", () => {
    const model = createExplorerModel();
    const told = vi.fn();
    model.subscribe(told);
    const before = model.snapshot();
    model.scrolled(50);
    expect(told).not.toHaveBeenCalled();
    expect(model.snapshot().scrollTop).toBe(50);
    const after = model.snapshot();
    model.scrolled(50);
    expect(model.snapshot()).toBe(after);
    expect(before.scrollTop).toBe(0);
  });
});
