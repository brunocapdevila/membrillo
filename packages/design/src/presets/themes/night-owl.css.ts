import { createDesignSystem } from "../../theme/create-design-system.ts";
import { nightOwl } from "../presets.ts";

/** The nightOwl preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(nightOwl, "night-owl");
