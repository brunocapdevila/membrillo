import { describe, expect, it } from "vite-plus/test";
import { nestedRadius, radiusAround, radiusThrough } from "../src/theme/radius.ts";

describe("nested radius", () => {
  it("is the outer radius less the inset and border, never negative", () => {
    expect(nestedRadius("12px", "4px")).toBe("max(0px, calc(12px - 4px - 0px))");
    expect(nestedRadius("var(--r)", "var(--p)", "1px")).toBe(
      "max(0px, calc(var(--r) - var(--p) - 1px))",
    );
  });

  it("makes elliptical corners when the insets differ", () => {
    const radius = nestedRadius("12px", { top: "2px", right: "4px", bottom: "6px", left: "8px" });
    const [horizontal, vertical] = radius.split(" / ");
    expect(horizontal).toBe(
      ["8px", "4px", "4px", "8px"].map((s) => `max(0px, calc(12px - ${s} - 0px))`).join(" "),
    );
    expect(vertical).toBe(
      ["2px", "2px", "6px", "6px"].map((s) => `max(0px, calc(12px - ${s} - 0px))`).join(" "),
    );
  });

  it("adds every inset on the way out from the innermost box", () => {
    expect(radiusAround("4px", [])).toBe("4px");
    expect(radiusAround("4px", ["8px", "1px"])).toBe("calc(4px + 8px + 1px)");
  });

  it("subtracts every inset through a chain of boxes", () => {
    expect(radiusThrough("16px", [])).toBe("16px");
    expect(radiusThrough("16px", ["4px", "5px"])).toBe("max(0px, calc(16px - 4px - 5px))");
  });
});
