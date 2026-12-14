import { describe, expect, it } from "vite-plus/test";
import { eyeDragging, startEyeDrag, startsEyeDrag } from "../src/inputs/eye-drag.ts";

const order = ["a", "b", "c", "d", "e"];

/** Systems hidden as `hidden` says, and every change made, in order. */
const systems = (...hidden: string[]) => {
  const off = new Set(hidden);
  const changes: string[] = [];
  return {
    off,
    changes,
    shown: (id: string) => !off.has(id),
    set: (id: string, show: boolean) => {
      changes.push(`${show ? "show" : "hide"} ${id}`);
      if (show) off.delete(id);
      else off.add(id);
    },
  };
};

describe("dragging over the eyes", () => {
  it("flips the eye pressed, and sets every eye passed as it became", () => {
    const state = systems("c");
    const drag = startEyeDrag("a", order, state.shown, state.set);
    drag.over("b");
    drag.over("c");
    expect([...state.off].sort()).toEqual(["a", "b", "c"]);
    // c was hidden already: left as it was.
    expect(state.changes).toEqual(["hide a", "hide b"]);
  });

  it("shows when the eye pressed was hidden, whatever the others were", () => {
    const state = systems("c", "d");
    const drag = startEyeDrag("d", order, state.shown, state.set);
    drag.over("c");
    drag.over("b");
    expect([...state.off]).toEqual([]);
  });

  it("sets the rows a quick drag skipped, either way, and back over them changes nothing", () => {
    const state = systems();
    const drag = startEyeDrag("b", order, state.shown, state.set);
    drag.over("e");
    expect([...state.off].sort()).toEqual(["b", "c", "d", "e"]);
    drag.over("a");
    expect([...state.off].sort()).toEqual(["a", "b", "c", "d", "e"]);
    const changes = state.changes.length;
    drag.over("c");
    drag.over("c");
    expect(state.changes).toHaveLength(changes);
  });

  it("passes over what is no system's eye, and starts its rows at an eye found later", () => {
    const state = systems();
    const drag = startEyeDrag("gone", order, state.shown, state.set);
    drag.over("nowhere");
    drag.over("c");
    expect(state.changes).toEqual(["hide gone", "hide c"]);
  });
});

describe("an eye drag whose pointerup never came", () => {
  it("sets no eye on a move with no button held", () => {
    const hidden = new Set<string>();
    const order = ["a", "b", "c"];
    const page = new EventTarget() as EventTarget & { elementFromPoint: (x: number) => unknown };
    // The eye under the pointer: x names the row.
    page.elementFromPoint = (x: number) => ({
      closest: () => ({ getAttribute: () => order[x] }),
    });
    const drag = startEyeDrag(
      "a",
      order,
      (id) => !hidden.has(id),
      (id, show) => (show ? hidden.delete(id) : hidden.add(id)),
    );
    eyeDragging(page as unknown as Document, drag);
    expect([...hidden]).toEqual(["a"]);
    // The pointerup was swallowed (a context menu, a blur): the pointer moves, no button held.
    const move = Object.assign(new Event("pointermove"), { clientX: 2, clientY: 0, buttons: 0 });
    page.dispatchEvent(move);
    expect([...hidden]).toEqual(["a"]);
  });
});

describe("what starts a drag", () => {
  const down = (init: Partial<PointerEvent>) =>
    startsEyeDrag({
      button: 0,
      pointerType: "mouse",
      width: 1,
      height: 1,
      pressure: 0.5,
      detail: 1,
      ...init,
    });
  it("a mouse's or a pen's main button, never a touch, another button or a screen reader", () => {
    expect(down({})).toBe(true);
    expect(down({ pointerType: "pen" })).toBe(true);
    expect(down({ pointerType: "touch" })).toBe(false);
    expect(down({ button: 2 })).toBe(false);
    expect(down({ width: 0, height: 0 })).toBe(false);
    expect(down({ pressure: 0, detail: 0 })).toBe(false);
  });
});
