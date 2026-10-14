import {
  chevron,
  description as descriptionStyle,
  errorText,
  field,
  groupButton,
  groupedInput,
  input,
  inputGroup,
  label as labelStyle,
  menu,
  menuCheck,
  menuItem,
  menuLabel,
  scrubLabel,
  selectTrigger,
  selectValue,
  type FieldVariants,
} from "membrillo-design/styles";
import { useRef, type ReactNode } from "react";
import { useMove } from "react-aria";
import {
  Button as AriaButton,
  ComboBox as AriaComboBox,
  FieldError,
  Group,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  NumberField as AriaNumberField,
  Select as AriaSelect,
  SelectValue,
  Text,
  TextField as AriaTextField,
  type ComboBoxProps as AriaComboBoxProps,
  type ListBoxItemProps,
  type NumberFieldProps as AriaNumberFieldProps,
  type SelectProps as AriaSelectProps,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";
import { withClass } from "./class-names.ts";
import { useControlledState } from "./controlled-state.ts";
import { Popover } from "./popover.tsx";

type Layout = NonNullable<NonNullable<FieldVariants>["layout"]>;

/** What every field shows around its control. */
interface FieldParts {
  label?: string;
  description?: string;
  errorMessage?: string;
  /** Label above the control, or beside it as an inspector row. */
  layout?: Layout;
}

function Help({ description, errorMessage }: FieldParts) {
  return (
    <>
      {description && (
        <Text slot="description" className={descriptionStyle}>
          {description}
        </Text>
      )}
      <FieldError className={errorText}>{errorMessage}</FieldError>
    </>
  );
}

export type TextFieldProps = AriaTextFieldProps & FieldParts & { placeholder?: string };

export function TextField({
  label,
  description,
  errorMessage,
  layout,
  placeholder,
  className,
  ...props
}: TextFieldProps) {
  return (
    <AriaTextField {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <Input className={input} placeholder={placeholder} />
      <Help description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}

export type NumberFieldProps = AriaNumberFieldProps &
  FieldParts & {
    /** Increment and decrement buttons inside the box; off, as in most editors. */
    steppers?: boolean;
    /** Value per pixel dragged on the label; `step`, or 1, by default. */
    scrubStep?: number;
  };

/**
 * A number field whose label scrubs: drag it sideways to change the value,
 * shift for ten times faster, alt for ten times finer, as Blender and Unity do.
 */
export function NumberField({
  label,
  description,
  errorMessage,
  layout,
  steppers = false,
  scrubStep,
  value,
  defaultValue,
  onChange,
  minValue,
  maxValue,
  step,
  className,
  ...props
}: NumberFieldProps) {
  const [current, setCurrent] = useControlledState(value, defaultValue ?? 0, onChange);
  const start = useRef({ value: 0, dragged: 0 });
  const perPixel = scrubStep ?? step ?? 1;
  const decimals = Math.max(0, -Math.floor(Math.log10(perPixel)));
  const { moveProps } = useMove({
    onMoveStart() {
      start.current = { value: Number.isNaN(current) ? 0 : current, dragged: 0 };
    },
    onMove({ deltaX, shiftKey, altKey, pointerType }) {
      if (pointerType === "keyboard") return;
      const rate = shiftKey ? 10 : altKey ? 0.1 : 1;
      start.current.dragged += deltaX * rate;
      const raw = start.current.value + start.current.dragged * perPixel;
      const clamped = Math.min(maxValue ?? Infinity, Math.max(minValue ?? -Infinity, raw));
      setCurrent(Number(clamped.toFixed(decimals + (altKey ? 1 : 0))));
    },
  });
  return (
    <AriaNumberField
      {...props}
      value={current}
      onChange={setCurrent}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      className={withClass(field({ layout }), className)}
    >
      {label && (
        <Label {...moveProps} className={scrubLabel}>
          {label}
        </Label>
      )}
      <Group className={inputGroup}>
        <Input className={groupedInput} />
        {steppers && (
          <>
            <AriaButton slot="decrement" className={groupButton}>
              −
            </AriaButton>
            <AriaButton slot="increment" className={groupButton}>
              +
            </AriaButton>
          </>
        )}
      </Group>
      <Help description={description} errorMessage={errorMessage} />
    </AriaNumberField>
  );
}

/** One option of a Select or ComboBox: a menu-like row with a check when chosen. */
export function Option({
  children,
  ...props
}: Omit<ListBoxItemProps, "children"> & { children: string }) {
  return (
    <ListBoxItem {...props} textValue={children} className={menuItem}>
      {({ isSelected }) => (
        <>
          <span className={menuCheck} aria-hidden>
            {isSelected ? "✓" : ""}
          </span>
          <span className={menuLabel}>{children}</span>
        </>
      )}
    </ListBoxItem>
  );
}

export type SelectProps<T extends object> = Omit<AriaSelectProps<T>, "children"> &
  FieldParts & { children: ReactNode; placeholder?: string };

export function Select<T extends object>({
  label,
  description,
  errorMessage,
  layout,
  children,
  className,
  ...props
}: SelectProps<T>) {
  return (
    <AriaSelect {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <AriaButton className={selectTrigger}>
        <SelectValue className={selectValue} />
        <span className={chevron} aria-hidden>
          ▾
        </span>
      </AriaButton>
      <Help description={description} errorMessage={errorMessage} />
      <Popover placement="bottom start" style={{ minWidth: "var(--trigger-width)" }}>
        <ListBox className={menu}>{children}</ListBox>
      </Popover>
    </AriaSelect>
  );
}

export type ComboBoxProps<T extends object> = Omit<AriaComboBoxProps<T>, "children"> &
  FieldParts & { children: ReactNode; placeholder?: string };

export function ComboBox<T extends object>({
  label,
  description,
  errorMessage,
  layout,
  placeholder,
  children,
  className,
  ...props
}: ComboBoxProps<T>) {
  return (
    <AriaComboBox {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <Group className={inputGroup}>
        <Input className={groupedInput} placeholder={placeholder} />
        <AriaButton className={groupButton}>▾</AriaButton>
      </Group>
      <Help description={description} errorMessage={errorMessage} />
      <Popover placement="bottom start" style={{ minWidth: "var(--trigger-width)" }}>
        <ListBox className={menu}>{children}</ListBox>
      </Popover>
    </AriaComboBox>
  );
}
