import { createDesignSystem } from "../../theme/create-design-system.ts";
import { fieldGuide } from "../presets.ts";

/** The fieldGuide preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(fieldGuide, "field-guide");
