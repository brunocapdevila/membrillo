import { createDesignSystem } from "../../theme/create-design-system.ts";
import { dracula } from "../presets.ts";

/** The dracula preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(dracula, "dracula");
