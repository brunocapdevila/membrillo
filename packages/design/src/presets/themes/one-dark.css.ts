import { createDesignSystem } from "../../theme/create-design-system.ts";
import { oneDark } from "../presets.ts";

/** The oneDark preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(oneDark, "one-dark");
