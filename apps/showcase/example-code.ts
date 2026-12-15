/**
 * Each `<Example>`'s code, shown under it: the JSX inside it, as written in the page, highlighted
 * by Shiki when the page is built. The page ships HTML, not Shiki, and what is shown is what
 * runs, so the two cannot drift. Given to the example as its `code` prop.
 */
import MagicString from "magic-string";
import { parseSync } from "oxc-parser";
import { createHighlighter, type Highlighter } from "shiki";
import type { Plugin } from "vite-plus";

interface Node {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
}

const themes = { light: "github-light", dark: "github-dark" } as const;
let highlighter: Promise<Highlighter> | undefined;
const highlight = async (code: string) => {
  highlighter ??= createHighlighter({ themes: Object.values(themes), langs: ["tsx"] });
  // Both themes as variables (--shiki-light, --shiki-dark): the page's colour mode picks.
  return (await highlighter).codeToHtml(code, { lang: "tsx", themes, defaultColor: false });
};

/** The lines without the indent they all share, and without blank lines around them. */
export const dedent = (text: string) => {
  const lines = text.replace(/^\s*\n|\n\s*$/g, "").split("\n");
  const indent = Math.min(
    ...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length),
  );
  return lines.map((line) => line.slice(indent)).join("\n");
};

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && typeof (value as Node).type === "string";

/** Every `<Example>` element of a program with children and no `code` of its own. */
const examples = (node: unknown, found: Node[] = []): Node[] => {
  if (Array.isArray(node)) node.forEach((each) => examples(each, found));
  else if (isNode(node)) {
    const opening = node.openingElement as Node | undefined;
    const name = opening?.name as Node | undefined;
    const attributes = (opening?.attributes ?? []) as Node[];
    if (
      node.type === "JSXElement" &&
      name?.type === "JSXIdentifier" &&
      name.name === "Example" &&
      node.closingElement &&
      !attributes.some((each) => (each.name as Node | undefined)?.name === "code")
    )
      found.push(node);
    for (const value of Object.values(node)) if (typeof value === "object") examples(value, found);
  }
  return found;
};

export const exampleCode = (include: RegExp): Plugin => ({
  name: "showcase:example-code",
  enforce: "pre",
  async transform(source, id) {
    if (!include.test(id)) return;
    const { program } = parseSync(id, source);
    const found = examples(program);
    if (!found.length) return;
    const out = new MagicString(source);
    for (const example of found) {
      const opening = example.openingElement as Node;
      const closing = example.closingElement as Node;
      const html = await highlight(dedent(source.slice(opening.end, closing.start)));
      out.appendLeft(opening.end - 1, ` code={${JSON.stringify(html)}}`);
    }
    return { code: out.toString(), map: out.generateMap({ hires: true }) };
  },
});
