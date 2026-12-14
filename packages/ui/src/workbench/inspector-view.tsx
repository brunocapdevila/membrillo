import {
  Checkbox,
  ColorPicker,
  Foldout,
  NumberField,
  Option,
  Select,
  TextField,
  VectorField,
} from "../index.ts";
import type { ReactNode } from "react";
import {
  mergeValue,
  mergeVector,
  sectionsOf,
  withAxis,
  type Property,
  type Values,
} from "./inspector.ts";
import * as css from "@membrillo/design/styles/workbench";

export interface InspectorProps {
  schema: Property[];
  /** The selected objects; their properties merge, mixed where they differ. */
  objects: Values[];
  /**
   * An edit: `update` takes each selected object's current value of `key` to
   * its new one, so an edit to one axis of a mixed vector keeps the others.
   */
  onChange: (key: string, update: (current: unknown) => unknown) => void;
  /** Shown when nothing is selected. */
  empty?: ReactNode;
}

function Row({
  property,
  objects,
  onChange,
}: {
  property: Property;
  objects: Values[];
  onChange: InspectorProps["onChange"];
}) {
  const set = (value: unknown) => onChange(property.key, () => value);
  const merged = mergeValue(objects, property.key)!;
  const { label } = property;
  switch (property.kind) {
    case "text":
      return (
        <TextField
          layout="inline"
          label={label}
          value={merged.mixed || typeof merged.value !== "string" ? "" : merged.value}
          placeholder={merged.mixed ? "Mixed" : undefined}
          onChange={set}
        />
      );
    case "boolean":
      return (
        <Checkbox
          isSelected={!merged.mixed && merged.value === true}
          isIndeterminate={merged.mixed}
          onChange={set}
        >
          {label}
        </Checkbox>
      );
    case "number":
      return (
        <NumberField
          layout="inline"
          label={label}
          value={merged.mixed ? NaN : (merged.value as number)}
          placeholder={merged.mixed ? "—" : undefined}
          minValue={property.min}
          maxValue={property.max}
          step={property.step}
          onChange={(value) => !Number.isNaN(value) && set(value)}
        />
      );
    case "select":
      return (
        <Select
          layout="inline"
          label={label}
          placeholder="Mixed"
          selectedKey={merged.mixed ? null : (merged.value as string)}
          onSelectionChange={(key) => key !== null && set(String(key))}
        >
          {property.options.map((option) => (
            <Option key={option.id} id={option.id}>
              {option.label}
            </Option>
          ))}
        </Select>
      );
    case "color":
      return (
        <div className={css.inspectorRow}>
          <span className={css.inspectorLabel}>{label}</span>
          <ColorPicker
            label={merged.mixed ? "Mixed" : undefined}
            value={merged.value as string}
            onChange={(color) => set(color.toString("hex"))}
          />
        </div>
      );
    case "vector": {
      const vector = mergeVector(objects, property.key)!;
      return (
        <VectorField
          label={label}
          value={vector.value}
          mixed={vector.mixed}
          axes={property.axes}
          step={property.step}
          // Only the edited axis goes to every object; the others keep theirs.
          onChange={(next, axis) =>
            onChange(property.key, (current) => withAxis(current as number[], axis, next[axis]!))
          }
        />
      );
    }
  }
}

/**
 * An inspector: the selected objects' properties from a schema, in foldouts
 * by group, as property rows. With several selected, values they share show,
 * and those they do not show as mixed until edited, which sets them all.
 */
export function Inspector({ schema, objects, onChange, empty }: InspectorProps) {
  if (objects.length === 0)
    return <div className={css.inspectorEmpty}>{empty ?? "Nothing selected"}</div>;
  return (
    <div className={css.inspector}>
      {objects.length > 1 && (
        <div className={css.inspectorEmpty}>{objects.length} objects selected</div>
      )}
      {sectionsOf(schema).map(([group, properties]) => {
        const rows = properties.map((property) => (
          <Row key={property.key} property={property} objects={objects} onChange={onChange} />
        ));
        return group === undefined ? (
          <div key="" className={css.inspectorSection}>
            {rows}
          </div>
        ) : (
          <Foldout key={group} title={group} defaultExpanded>
            {rows}
          </Foldout>
        );
      })}
    </div>
  );
}
