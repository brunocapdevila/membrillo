import { createDesignSystem } from "../../theme/create-design-system.ts";
import { github } from "../presets.ts";

/** The github preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(github, "github");
