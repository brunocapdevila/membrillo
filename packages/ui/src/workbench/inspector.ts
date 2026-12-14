/**
 * An inspector's schema: the properties of the selected objects, by kind.
 * The inspector merges a property across the selection: one value when they
 * agree, "mixed" when they differ, axis by axis for vectors.
 */

interface Base {
  key: string;
  label: string;
  /** The foldout it goes in; properties without one come first, ungrouped. */
  group?: string;
}

export type Property = Base &
  (
    | { kind: "text" }
    | { kind: "boolean" }
    | { kind: "number"; min?: number; max?: number; step?: number }
    | { kind: "select"; options: { id: string; label: string }[] }
    | { kind: "color" }
    | { kind: "vector"; axes?: string[]; step?: number }
  );

export type Values = Record<string, unknown>;

export interface Merged {
  /** The value they share, or the first one's when they differ. */
  value: unknown;
  mixed: boolean;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A property merged across the selection. Undefined when nothing is selected. */
export function mergeValue(objects: readonly Values[], key: string): Merged | undefined {
  const [first, ...rest] = objects;
  if (!first) return undefined;
  return { value: first[key], mixed: rest.some((object) => !same(object[key], first[key])) };
}

/** A vector property merged axis by axis: an axis is mixed where the selection differs on it. */
export function mergeVector(
  objects: readonly Values[],
  key: string,
): { value: number[]; mixed: boolean[] } | undefined {
  const [first, ...rest] = objects;
  if (!first) return undefined;
  const value = first[key] as number[];
  return {
    value,
    mixed: value.map((axis, i) => rest.some((object) => (object[key] as number[])[i] !== axis)),
  };
}

/** A vector with one axis set, the others as `vector` has them: an edit to a mixed selection. */
export const withAxis = (vector: readonly number[], axis: number, value: number) =>
  vector.map((current, i) => (i === axis ? value : current));

/** The schema in sections, in order of first appearance: the ungrouped first. */
export function sectionsOf(schema: readonly Property[]): [string | undefined, Property[]][] {
  const sections = new Map<string | undefined, Property[]>([[undefined, []]]);
  for (const property of schema) {
    const list = sections.get(property.group) ?? [];
    list.push(property);
    sections.set(property.group, list);
  }
  return [...sections].filter(([, list]) => list.length > 0);
}
