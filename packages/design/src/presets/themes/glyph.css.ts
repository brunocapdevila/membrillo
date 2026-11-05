import { createDesignSystem } from "../../theme/create-design-system.ts";
import { glyph } from "../presets.ts";

/** The glyph preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(glyph, "glyph");
