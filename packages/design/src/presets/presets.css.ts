import { createDesignSystem } from "../theme/create-design-system.ts";
import { glyph, pro, quince, workbench } from "./presets.ts";

/** Each preset as a theme class: put it on any element. */
export const presetThemes = {
  workbench: createDesignSystem(workbench, "workbench"),
  pro: createDesignSystem(pro, "pro"),
  glyph: createDesignSystem(glyph, "glyph"),
  quince: createDesignSystem(quince, "quince"),
};
