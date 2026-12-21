/**
 * Finding 31-1: base.css.ts gives every element the theme's `corner-shape` (squircle); a circle or
 * capsule must say `corner-shape: round` to stay round. Two full-radius styles did not (`<Panel radius="full">`: ui's `panel-round`).
 */
import { setAdapter } from "@vanilla-extract/css/adapter";
import { endFileScope, setFileScope } from "@vanilla-extract/css/fileScope";
import { describe, expect, it } from "vite-plus/test";

type Rule = { selector?: string; rule?: Record<string, unknown> } & Record<string, unknown>;
const appended: Rule[] = [];
setAdapter({
  appendCss: (css) => appended.push(css as Rule),
  registerClassName() {},
  registerComposition() {},
  markCompositionUsed() {},
  onEndFileScope() {},
  getIdentOption: () => "debug",
});

setFileScope("packages/design/tests/finding-31-1.test.ts", "finding");
const color = await import("../src/styles/color.css.ts");
const { sprinkles } = await import("../src/styles/sprinkles.css.ts");
const { vars } = await import("../src/theme/contract.css.ts");
endFileScope();

/** The style objects vanilla-extract appended for a class name (one or several, space-separated). */
const rulesFor = (classes: string) =>
  appended
    .filter((css) => classes.split(" ").some((name) => css.selector === name))
    .map((css) => css.rule ?? {});

const cornerShapeOf = (classes: string) =>
  rulesFor(classes)
    .map((rule) => rule.cornerShape)
    .find((value) => value !== undefined);

describe("finding 31-1: full-radius styles keep round corners", () => {
  it("a control (roundCorners) is round, as the reference", () => {
    expect(cornerShapeOf(color.colorSliderTrack)).toBe("round");
  });

  it("the colour wheel's track is round", () => {
    const rules = rulesFor(color.colorWheelTrack);
    expect(rules.some((rule) => rule.borderRadius === vars.radius.full)).toBe(true);
    expect(cornerShapeOf(color.colorWheelTrack)).toBe("round");
  });

  it("the borderRadius sprinkle's full value is round", () => {
    const classes = sprinkles({ borderRadius: "full" });
    const rules = rulesFor(classes);
    expect(rules.some((rule) => rule.borderRadius === vars.radius.full)).toBe(true);
    expect(cornerShapeOf(classes)).toBe("round");
  });
});
