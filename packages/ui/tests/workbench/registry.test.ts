import { expect, it } from "vite-plus/test";
import { createRegistry } from "./registry.ts";

it("a replaced command removed first never answers again once its replacement goes", () => {
  const registry = createRegistry({ platform: "mac" });
  const removeA = registry.register({ id: "x", title: "A", run: () => {} });
  const removeB = registry.register({ id: "x", title: "B", run: () => {} }, { replace: true });
  removeA();
  expect(registry.get("x")?.title).toBe("B");
  removeB();
  expect(registry.get("x")).toBeUndefined();
  expect(registry.list()).toEqual([]);
});

it("the command a replacement hid answers again once the replacement goes", () => {
  const registry = createRegistry({ platform: "mac" });
  registry.register({ id: "x", title: "A", run: () => {} });
  const removeB = registry.register({ id: "x", title: "B", run: () => {} }, { replace: true });
  removeB();
  expect(registry.get("x")?.title).toBe("A");
});
