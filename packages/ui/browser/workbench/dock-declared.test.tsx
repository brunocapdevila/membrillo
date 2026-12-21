import { I18nProvider } from "../../src/index.ts";
import {
  createContext,
  type ReactNode,
  StrictMode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  activate,
  Dock,
  type DockProps,
  floatPanel,
  type Layout,
  movePanel,
  panelsOf,
  split,
  tabs,
  toggleFoldedGroup,
  toggleMaximizedGroup,
  usePanelShown,
  type WhenHidden,
} from "../../src/workbench/index.ts";
import { settled as settle } from "./settled.ts";

/** `Dock.Panel`: declared where its state is, drawn in the dock; and what becomes of it out of sight. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
  vi.restoreAllMocks();
});

const start: Layout = {
  root: split("all", "row", [
    tabs("side", ["tree", "notes"]),
    split("right", "column", [tabs("main", ["view"]), tabs("below", ["log"])]),
  ]),
  floating: [],
};

async function shown(
  children: ReactNode,
  {
    layout: from = start,
    strict = true,
    ...props
  }: Partial<Omit<DockProps, "children">> & { strict?: boolean } = {},
) {
  let change: (next: (layout: Layout) => Layout) => void;
  let redraw: (children: ReactNode) => void;
  let layout = from;
  function Page() {
    const [now, setNow] = useState(from);
    const [inside, setInside] = useState(children);
    change = setNow;
    redraw = setInside;
    layout = now;
    return (
      <Dock {...props} layout={now} onLayoutChange={setNow}>
        {inside}
      </Dock>
    );
  }
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 900px; height: 600px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  const page = (
    <I18nProvider locale="en-GB">
      <Page />
    </I18nProvider>
  );
  root.render(strict ? <StrictMode>{page}</StrictMode> : page);
  await settle();
  const of = <T extends HTMLElement>(selector: string) => host!.querySelector<T>(selector)!;
  return {
    of,
    layout: () => layout,
    to: async (next: (layout: Layout) => Layout) => {
      change(next);
      await settle();
    },
    draw: async (next: ReactNode) => {
      redraw(next);
      await settle();
    },
    group: (id: string) => of(`[data-dock-group="${id}"]`),
  };
}

const Theme = createContext("none");
/** A panel's content that tells what it lives through. */
function Content({ name, log }: { name: string; log: string[] }) {
  const theme = useContext(Theme);
  const box = useRef<HTMLDivElement>(null);
  const inSight = usePanelShown();
  useLayoutEffect(() => {
    log.push(`${name} starts ${box.current!.offsetHeight > 0 ? "in place" : "with no size"}`);
    return () => void log.push(`${name} stops`);
  }, [name, log]);
  useEffect(() => void log.push(`${name} ${inSight ? "shown" : "hidden"}`), [name, log, inSight]);
  return (
    <div ref={box} data-content={name} data-theme={theme} style={{ height: 2000 }}>
      <input aria-label={name} />
    </div>
  );
}
const rect = { x: 100, y: 80, width: 300, height: 260 };
const others = (log: string[]) =>
  ["tree", "notes", "log"].map((id) => (
    <Dock.Panel key={id} id={id} title={id}>
      <Content name={id} log={log} />
    </Dock.Panel>
  ));

it("a panel and its actions see what is round them where they are written, and stay as they are moved", async () => {
  const log: string[] = [];
  function View() {
    const [count, setCount] = useState(0);
    const theme = useContext(Theme);
    return (
      <Dock.Panel
        id="view"
        title={`View ${count}`}
        actions={
          <button data-act={theme} onClick={() => setCount(count + 1)}>
            {count}
          </button>
        }
      >
        <Content name="view" log={log} />
      </Dock.Panel>
    );
  }
  const { of, to, group } = await shown(
    <>
      <Theme.Provider value="dark">
        <View />
      </Theme.Provider>
      {others(log)}
    </>,
  );
  const content = of("[data-content=view]");
  const action = of("[data-act=dark]");
  expect(content.dataset.theme).toBe("dark");
  expect(of("[data-content=log]").dataset.theme).toBe("none");
  expect(group("main").contains(content)).toBe(true);
  expect(group("main").contains(action)).toBe(true);
  expect(log.filter((line) => /^(view|log|tree) .*no size/.test(line))).toEqual([]);
  await userEvent.click(action);
  await settle();
  expect(action.textContent).toBe("1");
  expect(of("[data-panel=view]").textContent).toBe("View 1");
  of<HTMLInputElement>("input[aria-label=view]").value = "typed";
  content.closest("[role=tabpanel]")!.scrollTop = 333;
  log.length = 0;
  for (const change of [
    (layout: Layout) => toggleMaximizedGroup(layout, "main"),
    (layout: Layout) => toggleMaximizedGroup(layout, "main"),
    (layout: Layout) => movePanel(layout, "view", "below", "center"),
    (layout: Layout) => floatPanel(layout, "view", rect),
  ]) {
    await to(change);
    expect(of("[data-content=view]")).toBe(content);
    expect(of("[data-act=dark]")).toBe(action);
    expect(action.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(content.closest("[role=tabpanel]")!.scrollTop).toBe(333);
  }
  expect(of<HTMLInputElement>("input[aria-label=view]").value).toBe("typed");
  expect(log.filter((line) => line.startsWith("view"))).toEqual([]);
});

/** The log panel's life, its group behind a maximised one and back. */
async function hiddenAndBack(whenHidden: WhenHidden | undefined) {
  const log: string[] = [];
  const { of, to } = await shown(
    <>
      {["tree", "notes", "view"].map((id) => (
        <Dock.Panel key={id} id={id} title={id}>
          {id}
        </Dock.Panel>
      ))}
      <Dock.Panel id="log" title="Log" whenHidden={whenHidden}>
        <Content name="log" log={log} />
      </Dock.Panel>
    </>,
    // Strict, React starts effects twice as it shows them again too.
    { strict: false },
  );
  const content = of("[data-content=log]");
  of<HTMLInputElement>("input[aria-label=log]").value = "typed";
  content.closest("[role=tabpanel]")!.scrollTop = 222;
  log.length = 0;
  await to((layout) => toggleMaximizedGroup(layout, "main"));
  const hidden = log.splice(0);
  await to((layout) => toggleMaximizedGroup(layout, "main"));
  expect(of("[data-content=log]")).toBe(content);
  expect(content.offsetHeight).toBe(2000);
  expect(content.closest("[role=tabpanel]")!.scrollTop).toBe(222);
  expect(of<HTMLInputElement>("input[aria-label=log]").value).toBe("typed");
  return { hidden, back: log };
}

it("out of sight, a panel goes on and is told", async () => {
  expect(await hiddenAndBack(undefined)).toEqual({ hidden: ["log hidden"], back: ["log shown"] });
});

it("out of sight, one that pauses stops its effects and keeps the rest", async () => {
  expect(await hiddenAndBack("pause")).toEqual({
    hidden: ["log stops"],
    back: ["log starts in place", "log shown"],
  });
});

it("one that pauses starts only once its tab is chosen, and stops as its group folds", async () => {
  const log: string[] = [];
  const { to } = await shown(
    ["tree", "notes", "view", "log"].map((id) => (
      <Dock.Panel key={id} id={id} title={id} whenHidden="pause">
        {id === "notes" ? <Content name="notes" log={log} /> : id}
      </Dock.Panel>
    )),
    {
      foldable: true,
      layout: {
        root: split("all", "column", [tabs("side", ["tree", "notes"]), tabs("main", ["view"])]),
        floating: [],
      },
    },
  );
  expect(log).toEqual([]);
  await to((layout) => activate(layout, "notes"));
  expect(log).toContain("notes starts in place");
  log.length = 0;
  await to((layout) => toggleFoldedGroup(layout, "side"));
  expect(log).toEqual(["notes stops"]);
});

it("a panel of a dock nested in one out of sight is out of sight", async () => {
  const log: string[] = [];
  const inner: Layout = { root: tabs("inner", ["part"]), floating: [] };
  const { to } = await shown(
    <>
      <Dock.Panel id="log" title="Log">
        <Dock layout={inner} onLayoutChange={() => {}}>
          <Dock.Panel id="part" title="Part" whenHidden="pause">
            <Content name="part" log={log} />
          </Dock.Panel>
        </Dock>
      </Dock.Panel>
      <Dock.Panel id="view" title="View">
        view
      </Dock.Panel>
    </>,
  );
  expect(log.at(-1)).toBe("part shown");
  log.length = 0;
  await to((layout) => toggleMaximizedGroup(layout, "main"));
  expect(log).toEqual(["part stops"]);
});

it("a panel no longer declared goes, the others as they were, and comes back in its place", async () => {
  const log: string[] = [];
  const view = (
    <Dock.Panel key="view" id="view" title="View">
      <Content name="view" log={log} />
    </Dock.Panel>
  );
  const { of, draw, layout, group } = await shown([...others(log), view]);
  const tree = of("[data-content=tree]");
  log.length = 0;
  await draw(others(log));
  expect(of("[data-content=view]")).toBeNull();
  expect(group("main")).toBeNull();
  expect(of("[data-content=tree]")).toBe(tree);
  expect(log).toEqual(["view stops"]);
  expect(panelsOf(layout())).toContain("view");
  await draw([...others(log), view]);
  expect(group("main").contains(of("[data-content=view]"))).toBe(true);
});

it("two panels of one id: the first is drawn, the second said", async () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const { of } = await shown(
    <>
      <Dock.Panel id="view" title="First">
        <p data-content="first" />
      </Dock.Panel>
      <Dock.Panel id="view" title="Second">
        <p data-content="second" />
      </Dock.Panel>
    </>,
  );
  expect(of("[data-content=first]")).not.toBeNull();
  expect(of("[data-content=second]")).toBeNull();
  expect(of("[data-panel=view]").textContent).toBe("First");
  expect(said).toHaveBeenCalledWith('Two panels of one Dock have the id "view"');
});

it("F6 from inside a panel steps to the next group", async () => {
  const { of, group } = await shown([
    ...others([]),
    <Dock.Panel key="view" id="view" title="View">
      <input aria-label="view" />
    </Dock.Panel>,
  ]);
  await userEvent.click(of("input[aria-label=view]"));
  await userEvent.keyboard("{F6}");
  expect(group("below").contains(document.activeElement)).toBe(true);
});

it.each([
  [
    "a panel",
    (dialog: ReactNode) => [
      ...others([]),
      <Dock.Panel key="view" id="view" title="View">
        {dialog}
      </Dock.Panel>,
    ],
  ],
  [
    "the dock, beside its panels",
    (dialog: ReactNode) => [
      ...others([]),
      <Dock.Panel key="view" id="view" title="View" />,
      dialog,
    ],
  ],
])(
  "a dialog opened from %s, on the page's top, keeps its keys from the dock",
  async (_, inside) => {
    const dialog = createPortal(
      <div role="dialog" data-dialog>
        <input aria-label="in dialog" />
      </div>,
      document.body,
    );
    const { of } = await shown(inside(<span key="dialog">{dialog}</span>));
    const field = document.querySelector<HTMLInputElement>("[data-dialog] input")!;
    await userEvent.click(field);
    await userEvent.keyboard("{F6}");
    // Not taken into the dock (Firefox gives an F6 nothing took to its own toolbar).
    expect(of("[data-dock-group]")).not.toBeNull();
    expect(host!.contains(document.activeElement)).toBe(false);
  },
);

it("a panel that throws stops alone", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const told: string[] = [];
  function Broken(): ReactNode {
    throw new Error("no luck");
  }
  const { of } = await shown(
    [
      ...others([]),
      <Dock.Panel key="view" id="view" title="View">
        <Broken />
      </Dock.Panel>,
    ],
    { onPanelError: (panel) => told.push(panel) },
  );
  expect(of("[data-panel-failed=view]").textContent).toContain("no luck");
  expect(of("[data-content=tree]")).not.toBeNull();
  expect(told).toContain("view");
});
