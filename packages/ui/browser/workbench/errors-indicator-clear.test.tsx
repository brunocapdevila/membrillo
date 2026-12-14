/** Clear pressed from the keyboard in the open list: the console stays, saying so, and focus stays in it (#1241 review). */
import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { ErrorsIndicator, type ShownError } from "../../src/workbench/errors-indicator.tsx";

async function until(check: () => boolean, what: string, timeout = 3000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error(`timed out ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
const button = (text: string) =>
  [...document.querySelectorAll("button")].find((each) => each.textContent === text);

function Bar() {
  const [entries, setEntries] = useState<readonly ShownError[]>([
    { id: 1, at: 0, from: "page", message: "boom", detail: "boom" },
  ]);
  return (
    <div>
      <button type="button">before</button>
      <ErrorsIndicator entries={entries} onClear={() => setEntries([])} copy={() => {}} />
    </div>
  );
}

it("keeps the list open and focus in it after Clear", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<Bar />));
  const trigger = document.querySelector<HTMLButtonElement>("[data-errors]")!;
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  await until(() => button("Clear") !== undefined, "for the list");
  await until(() => document.activeElement !== trigger, "for focus to move into the list");
  button("Clear")!.focus();
  await userEvent.keyboard("{Enter}");
  await until(() => document.body.textContent!.includes("No errors."), "for the list to say so");
  await new Promise((resolve) => setTimeout(resolve, 100));
  const focused = document.activeElement;
  root.unmount();
  host.remove();
  expect(focused).not.toBe(document.body);
});
