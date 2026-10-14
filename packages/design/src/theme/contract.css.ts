import { createThemeContract, createVar } from "@vanilla-extract/css";
import { stockTokens } from "./tokens.ts";

/** The theme contract: one CSS variable per token, shared by every design system. */
export const vars = createThemeContract(stockTokens);

/**
 * Density: a multiplier of spacing and control sizes. Not part of the
 * contract, so a theme never sets it and a density class always wins;
 * unset, it is 1.
 */
export const densityScale = createVar();
