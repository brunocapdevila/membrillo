import { globalStyle } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";

/**
 * Base styles: import this file once for its side effects. Every selector is
 * wrapped in `:where()`, so any class overrides it.
 */

globalStyle("*, *::before, *::after", { boxSizing: "border-box" });

globalStyle(":where(html)", { WebkitTextSizeAdjust: "100%", textSizeAdjust: "100%" });

globalStyle(":where(body)", {
  margin: 0,
  background: vars.color.surface["0"],
  color: vars.color.fg,
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.md,
  lineHeight: vars.font.lineHeight.normal,
  WebkitFontSmoothing: "antialiased",
});

globalStyle(":where(button, input, select, textarea)", { font: "inherit", color: "inherit" });

globalStyle(":where(:focus-visible)", focusRing);

globalStyle("::selection", { background: vars.color.selection });
