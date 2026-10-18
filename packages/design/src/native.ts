import { button, input, link } from "./styles/index.ts";

/**
 * Membrillo's recipes on a page's native controls, for pages written as plain
 * HTML: buttons, selects and links get the recipe classes, including controls
 * added later by the page's code (a MutationObserver follows `root`). The
 * recipes match native states too (`:hover`, `:disabled`, `aria-pressed`), so
 * the page's code stays as it is. An element marked `data-native` is left alone.
 */
const classes: [selector: string, className: string][] = [
  ["button", button({ intent: "secondary", size: "sm" })],
  ["select", input],
  ["a", link],
];

const dress = (element: Element) => {
  if (element.closest("[data-native]")) return;
  for (const [selector, className] of classes) {
    if (element.matches(selector)) element.classList.add(...className.split(" "));
  }
};

export const skin = (root: HTMLElement = document.body): MutationObserver => {
  for (const [selector] of classes) root.querySelectorAll(selector).forEach(dress);
  const observer = new MutationObserver((changes) => {
    for (const change of changes) {
      for (const node of change.addedNodes) {
        if (!(node instanceof Element)) continue;
        dress(node);
        for (const [selector] of classes) node.querySelectorAll(selector).forEach(dress);
      }
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  return observer;
};
