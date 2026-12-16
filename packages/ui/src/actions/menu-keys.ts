/**
 * A shortcut's keys, one a cell: each modifier glyph its own ("⇧", "⌘"), then the key ("S",
 * "F1"). One spelled with plus signs ("Ctrl+Shift+E") is one cell: its words have no columns.
 */
export function keysOf(shortcut: string): string[] {
  if (/\w\+/u.test(shortcut)) return [shortcut];
  const modifiers = /^[⌃⌥⇧⌘]/u;
  const keys: string[] = [];
  let rest = shortcut;
  while (rest.length > 1 && modifiers.test(rest)) {
    keys.push(rest[0]!);
    rest = rest.slice(1);
  }
  return rest ? [...keys, rest] : keys;
}
