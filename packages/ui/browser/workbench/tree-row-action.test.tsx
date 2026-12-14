import { I18nProvider, Tree, TreeItem } from "../../src/index.ts";
import { memo, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

/**
 * A tree without selection that is given an `onAction` after it was drawn without one. Its rows'
 * elements stay the same, so nothing but the tree itself says that they act now.
 */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const settle = () => new Promise((done) => setTimeout(done, 80));

/** The same elements at every draw of the page: only the tree itself is drawn again. */
const Rows = memo(function Rows() {
  return ["row-0", "row-1", "row-2"].map((id) => <TreeItem key={id} id={id} title={id} />);
});

async function shown() {
  const calls: string[] = [];
  let giveAction: () => void = () => {};
  function Page() {
    const [acts, setActs] = useState(false);
    giveAction = () => setActs(true);
    return (
      <Tree
        aria-label="Rows"
        selectionMode="none"
        {...(acts ? { onAction: (key) => void calls.push(String(key)) } : {})}
      >
        <Rows />
      </Tree>
    );
  }
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Page />
    </I18nProvider>,
  );
  const row = () => host!.querySelector<HTMLElement>('[role="row"][data-key="row-1"]')!;
  await expect.poll(row).toBeTruthy();
  await settle();
  return {
    calls,
    row,
    giveAction: async () => {
      giveAction();
      await settle();
    },
  };
}

it("a double click calls an onAction given after the tree was drawn without one", async () => {
  const { calls, row, giveAction } = await shown();
  await userEvent.click(row());
  await settle();
  expect(document.activeElement).toBe(row());
  await giveAction();
  await userEvent.dblClick(row());
  await settle();
  // With no selection, each click of the two acts.
  expect(calls).toEqual(["row-1", "row-1"]);
});

it("Enter calls an onAction given after the tree was drawn without one", async () => {
  const { calls, row, giveAction } = await shown();
  await userEvent.keyboard("{Tab}{ArrowDown}");
  await settle();
  expect(document.activeElement).toBe(row());
  await giveAction();
  await userEvent.keyboard("{Enter}");
  await settle();
  expect(calls).toEqual(["row-1"]);
});
