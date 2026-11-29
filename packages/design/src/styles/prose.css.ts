import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

/** Long-form text: articles, docs, landing copy. Styles the plain elements inside it. */
export const prose = style({
  maxWidth: "68ch",
  fontFamily: vars.font.family.prose,
  fontSize: "clamp(1rem, 0.95rem + 0.25vw, 1.125rem)",
  lineHeight: vars.font.lineHeight.relaxed,
  color: vars.color.fg,
});

globalStyle(`${prose} :where(h1, h2, h3)`, {
  fontFamily: vars.font.family.ui,
  lineHeight: vars.font.lineHeight.tight,
  letterSpacing: vars.font.letterSpacing.tight,
  marginBlock: "1.6em 0.5em",
  // A heading's lines of even length, never a word alone on the last.
  textWrap: "balance",
});
globalStyle(`${prose} :where(h1)`, {
  fontSize: "clamp(2rem, 1.5rem + 2.5vw, 3.25rem)",
  marginTop: 0,
});
globalStyle(`${prose} :where(h2)`, { fontSize: "clamp(1.4rem, 1.2rem + 1vw, 1.9rem)" });
globalStyle(`${prose} :where(h3)`, { fontSize: vars.font.size.xl });
// A paragraph's last line not left with one short word.
globalStyle(`${prose} :where(p, ul, ol)`, { marginBlock: "0.9em", textWrap: "pretty" });
// Bare links only: an <a> with a class (a recipe's button) keeps its own look.
globalStyle(`${prose} :where(a:not([class]))`, {
  color: vars.color.intent.accent.text,
  textDecorationThickness: "1px",
  textUnderlineOffset: "0.2em",
});
globalStyle(`${prose} :where(code)`, {
  fontFamily: vars.font.family.mono,
  fontSize: "0.9em",
  paddingInline: "0.3em",
  background: vars.color.surface["2"],
  borderRadius: vars.radius.sm,
});
globalStyle(`${prose} :where(blockquote)`, {
  margin: 0,
  paddingInlineStart: vars.space["4"],
  borderInlineStart: `${vars.border.thick} solid ${vars.color.intent.accent.border}`,
  color: vars.color.fgMuted,
});
