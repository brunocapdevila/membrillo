import { createDesignSystem } from "../../theme/create-design-system.ts";
import { rider } from "../presets.ts";

/** The rider preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(rider, "rider");
