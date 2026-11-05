import { createDesignSystem } from "../../theme/create-design-system.ts";
import { dusk } from "../presets.ts";

/** The dusk preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(dusk, "dusk");
