/** What `buttonFill` returns is a `style` attribute, as its doc says: `vp check` on this file holds the type. */
import { expect, it } from "vite-plus/test";
import { buttonFill } from "@membrillo/design/theme";
import { Button } from "../src/index.ts";

it("takes a fill as a button's own style", () => {
  const fill = buttonFill({ ground: "#1b1a17", ink: "#fffdf8" });
  const button = (
    <Button intent="primary" style={buttonFill({ ground: "#1b1a17", ink: "#fffdf8" })}>
      Save
    </Button>
  );
  expect(button.props.style).toEqual(fill);
});
