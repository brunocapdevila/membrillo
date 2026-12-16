import {
  chevron,
  description as descriptionStyle,
  errorText,
  field,
  form as formStyle,
  groupButton,
  groupedInput,
  input,
  inputGroup,
  label as labelStyle,
  scrubLabel,
  searchClear,
  searchIcon,
  selectTrigger,
  selectValue,
  textArea,
  token as tokenStyle,
  tokenInput,
  type FieldVariants,
} from "@membrillo/design/styles/field";
import { menu, menuCheck, menuItem, menuLabel } from "@membrillo/design/styles/menu";
import { ChevronIcon } from "../navigation/navigation.tsx";
import { type ContextType, useContext, useRef, type ReactNode } from "react";
import { useMove } from "react-aria";
import {
  Button as AriaButton,
  ButtonContext,
  ComboBox as AriaComboBox,
  FieldError,
  Form as AriaForm,
  Group,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  NumberField as AriaNumberField,
  NumberFieldStateContext,
  SearchField as AriaSearchField,
  Select as AriaSelect,
  SelectValue,
  Text,
  TextArea as AriaTextArea,
  TextField as AriaTextField,
  Token as AriaToken,
  TokenField as AriaTokenField,
  TokenInput,
  type ComboBoxProps as AriaComboBoxProps,
  type FormProps,
  type SearchFieldProps as AriaSearchFieldProps,
  type TokenFieldProps as AriaTokenFieldProps,
  type TokenFieldValue,
  type TokenProps,
  type ListBoxItemProps,
  type NumberFieldProps as AriaNumberFieldProps,
  type SelectProps as AriaSelectProps,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";
import { useControlledState } from "../look/controlled-state.ts";
import { ChoiceFilter } from "./choice-filter.tsx";
import * as filterCss from "@membrillo/design/styles/choice-filter";
import { Popover } from "../overlays/popover.tsx";
import {
  decimalsOf,
  nearestPreset,
  nudgeDecimals,
  nudgedValue,
  ownDecimals,
  presetStep,
  steppedValue,
} from "./number-keys.ts";
import { Icon } from "../icons/icon.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";

type Layout = NonNullable<NonNullable<FieldVariants>["layout"]>;

/** What every field shows around its control. */
export interface FieldParts {
  /** Text, or text with more to it: a description to read on hover. */
  label?: ReactNode;
  description?: string;
  errorMessage?: string;
  /** Label above the control, or beside it as an inspector row. */
  layout?: Layout;
}

export function Help({ description, errorMessage }: FieldParts) {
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
    /**
     * How far its arrow keys, its − and + move it (ten times as far with Shift), and its label a
     * pixel. Unlike `step`, no grid: a value between two nudges is shown, typed and kept as it is.
     * Its wheel is off. In place of `step`; `presets` go before it.
     */
    nudge?: number;
    /** Value per pixel dragged on the label; `step` or `nudge`, or 1, by default. */
    scrubStep?: number;
    /** Shown while it has no value: "—" for values that differ across a selection. */
    placeholder?: string;
    /**
     * The only values it takes, as a snapping's steps (15°, 45°, 90°): its − and +, and its
     * arrow keys, go to the next one; what is typed or scrubbed lands on the nearest.
     */
    presets?: readonly number[];
  };

/**
 * How a number field shows its value unless told otherwise: as typed, no
 * grouping (a seed of 172884 is not "172.884" in a Spanish locale), up to
 * four decimals.
 */
const plainNumber: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 4 };

/**
 * A number field whose label scrubs: drag it sideways to change the value,
 * shift for ten times faster, alt for ten times finer, as Blender and Unity do.
 * Its arrow keys go ten steps at a time with Shift (`steppedValue`).
 */
export function NumberField({
  label,
  description,
  errorMessage,
  layout,
  steppers = false,
  scrubStep,
  placeholder,
  value,
  defaultValue,
  onChange,
  minValue,
  maxValue,
  step,
  nudge: nudgeBy,
  className,
  formatOptions,
  presets,
  ...props
}: NumberFieldProps) {
  const [current, setOwn] = useControlledState(value, defaultValue ?? 0, onChange);
  const preset = presets !== undefined && presets.length > 0 ? presets : undefined;
  /** What it is set to, on a preset when it has them. */
  const setCurrent = (next: number) => setOwn(preset ? nearestPreset(next, preset) : next);
  /** How far a step goes where it is no grid; the presets' own steps go before it. */
  const nudge = preset === undefined && nudgeBy !== undefined && nudgeBy > 0 ? nudgeBy : undefined;
  const shownDecimals =
    formatOptions?.maximumFractionDigits ??
    Math.min(100, Math.max(ownDecimals, decimalsOf(nudge ?? 1)));
  const lowest = preset ? Math.min(...preset) : minValue;
  const highest = preset ? Math.max(...preset) : maxValue;
  /** Where its own − and + go: the next preset, or a nudge away; null at the end. */
  const toward = (direction: 1 | -1) => {
    if (preset) return presetStep(current, direction, preset);
    if (nudge === undefined) return null;
    const key = { key: direction > 0 ? "ArrowUp" : "ArrowDown", shiftKey: false };
    const next = nudgedValue(current, key, nudge, { minValue, maxValue });
    return next === current ? null : next;
  };
  const below = toward(-1);
  const above = toward(1);
  const start = useRef({ value: 0, dragged: 0 });
  /** The field's own state, as React Aria keeps it: what is typed, committed with Shift's arrows. */
  const fieldState = useRef<NumberFieldState | null>(null);
  /** Whether something was typed since the last step: what Shift's arrows commit first. */
  const typed = useRef(false);
  const perPixel = scrubStep ?? nudge ?? step ?? 1;
  const coarse = Math.max(0, -Math.floor(Math.log10(perPixel)));
  /** Scrubbed by the pointer since it went down: the click its release makes is not the label's. */
  const scrubbed = useRef(false);
  const { moveProps } = useMove({
    onMoveStart() {
      start.current = { value: Number.isNaN(current) ? 0 : current, dragged: 0 };
    },
    onMove({ deltaX, shiftKey, altKey, pointerType }) {
      if (pointerType === "keyboard") return;
      scrubbed.current = true;
      const rate = shiftKey ? 10 : altKey ? 0.1 : 1;
      start.current.dragged += deltaX * rate;
      const raw = start.current.value + start.current.dragged * perPixel;
      const clamped = Math.min(maxValue ?? Infinity, Math.max(minValue ?? -Infinity, raw));
      // A nudge has no grid: the value it started at keeps its decimals.
      const decimals = nudge === undefined ? coarse : nudgeDecimals(start.current.value, perPixel);
      // `|| 0`: dragged back across zero, a negative zero would show as "-0".
      setCurrent(Number(clamped.toFixed(decimals + (altKey ? 1 : 0))) || 0);
    },
  });
  return (
    <AriaNumberField
      {...props}
      formatOptions={{
        ...plainNumber,
        // All it keeps, shown: what is left out of sight would be lost when the field is left.
        ...(nudge !== undefined && { maximumFractionDigits: shownDecimals }),
        ...formatOptions,
      }}
      value={current}
      onDoubleClick={(event) => {
        props.onDoubleClick?.(event);
        if (
          !event.defaultPrevented &&
          defaultValue !== undefined &&
          Number.isFinite(defaultValue)
        ) {
          setCurrent(defaultValue);
          event.preventDefault();
        }
      }}
      onChange={(next) => {
        // Left with nothing new typed, it commits what it shows: the value as it is, rounded.
        const same = nudge !== undefined && Number(current.toFixed(shownDecimals)) === next;
        if (!same) setCurrent(next);
      }}
      minValue={lowest}
      maxValue={highest}
      // A wheel goes by `step`, which a preset puts back and a nudge has none of.
      isWheelDisabled={preset || nudge !== undefined ? true : props.isWheelDisabled}
      step={nudge === undefined ? step : undefined}
      className={withClass(field({ layout }), className)}
    >
      <FieldState into={fieldState} />
      {label && (
        <Label
          {...moveProps}
          onPointerDown={(event) => {
            // A new press: a scrub before it, released off the label (no click), is over.
            scrubbed.current = false;
            moveProps.onPointerDown?.(event);
          }}
          className={scrubLabel}
          // A scrub's release clicks the label, which would focus the field (its keys then its
          // own, not the app's: a note, a tool): a scrub is not a click on its label.
          onClick={(event) => {
            if (!scrubbed.current) return;
            scrubbed.current = false;
            event.preventDefault();
          }}
        >
          {label}
        </Label>
      )}
      <Group
        className={inputGroup}
        // Before the field's own arrows (its spin button's): one press, one change.
        onKeyDownCapture={(event) => {
          const state = fieldState.current;
          const range = { step: stepOf(step, formatOptions), minValue, maxValue };
          if (!state || props.isReadOnly || props.isDisabled) return;
          if (preset) {
            const direction = presetDirection(event.key);
            if (direction === 0) return;
            event.preventDefault();
            event.stopPropagation();
            // From what was typed (the field's number is what its box reads), before the commit
            // puts it on its nearest preset: 60 and down is 45, not the 15 below 60's nearest.
            const next = presetStep(typed.current ? state.numberValue : current, direction, preset);
            if (typed.current) state.commit();
            typed.current = false;
            // After the commit's value is in, or it would put the box back.
            setTimeout(() => next !== null && setCurrent(next), 0);
            return;
          }
          if (nudge !== undefined) {
            // From what was typed, else the value itself: what is shown of it is rounded.
            const from = typed.current ? state.numberValue : current;
            const next = nudgedValue(from, event, nudge, range);
            if (next === null) return;
            event.preventDefault();
            event.stopPropagation();
            // At once, so a key held counts every press; what is typed is committed first, and the
            // commit's value let in, or it would put the box back.
            if (!typed.current) return setCurrent(next);
            state.commit();
            typed.current = false;
            setTimeout(() => setCurrent(next), 0);
            return;
          }
          if (steppedValue(0, event, range) === null) return;
          event.preventDefault();
          event.stopPropagation();
          const key = { key: event.key, shiftKey: event.shiftKey };
          // What is typed first, as the field's own arrows take it; then ten steps from there.
          // (Only what is typed: a commit of what is shown puts it back over the step.)
          if (typed.current) state.commit();
          typed.current = false;
          setTimeout(() => {
            const next = steppedValue(fieldState.current?.numberValue ?? current, key, range);
            if (next !== null) setCurrent(next);
          }, 0);
        }}
      >
        <Input
          className={groupedInput}
          placeholder={placeholder}
          onInput={() => (typed.current = true)}
          onBlur={() => (typed.current = false)}
        />
        {steppers && (preset || nudge !== undefined) && (
          // Its own buttons, not the field's slots (those go by `step`): to the next preset, or a nudge on.
          <ButtonContext.Provider value={noSlots}>
            <AriaButton
              className={groupButton}
              aria-label="Decrease"
              isDisabled={below === null || props.isDisabled || props.isReadOnly}
              onPress={() => below !== null && setCurrent(below)}
            >
              −
            </AriaButton>
            <AriaButton
              className={groupButton}
              aria-label="Increase"
              isDisabled={above === null || props.isDisabled || props.isReadOnly}
              onPress={() => above !== null && setCurrent(above)}
            >
              +
            </AriaButton>
          </ButtonContext.Provider>
        )}
        {steppers && !preset && nudge === undefined && (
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

/** A number field's state, as React Aria keeps it (its context's, no package of its own). */
/** Up or down a preset for a key: the arrows and Page Up / Down (a page is one preset). */
const presetDirection = (key: string): 1 | -1 | 0 =>
  key === "ArrowUp" || key === "PageUp" ? 1 : key === "ArrowDown" || key === "PageDown" ? -1 : 0;

/** No slots: a button under it is its own, not the number field's increment or decrement. */
const noSlots = {};

type NumberFieldState = NonNullable<ContextType<typeof NumberFieldStateContext>>;

/** Hands the enclosing number field's state to `into`, each render (it draws nothing). */
function FieldState({ into }: { into: { current: NumberFieldState | null } }) {
  into.current = useContext(NumberFieldStateContext);
  return null;
}

/** A field's step as its own arrows go: given, else React Aria's (a percent's 1%, else 1). */
const stepOf = (step: number | undefined, format: Intl.NumberFormatOptions | undefined) =>
  step ?? (format?.style === "percent" ? 0.01 : 1);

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
  FieldParts & {
    children: ReactNode;
    placeholder?: string;
    searchable?: boolean;
    /**
     * Chosen from with the pointer, focus goes back to the page, so the next key is the app's
     * (melidrome: a note, not the select's type-to-find). Chosen from the keyboard, it stays.
     * Off by default: in a form, Tab goes on from the select.
     */
    releasesFocus?: boolean;
  };

export function Select<T extends object>({
  searchable = false,
  releasesFocus = false,
  label,
  description,
  errorMessage,
  layout,
  children,
  className,
  onOpenChange,
  ...props
}: SelectProps<T>) {
  const trigger = useRef<HTMLButtonElement>(null);
  // Chosen with the pointer (`releasesFocus`): focus the popover gives back goes on to the page.
  const byPointer = useRef(false);
  /** Until when focus given back to the trigger, the popover closed, goes on to the page. */
  const letGoUntil = useRef(0);
  const openChanged = (open: boolean) => {
    onOpenChange?.(open);
    const picked = byPointer.current;
    byPointer.current = false;
    // The popover gives focus back once it has closed (its exit animation): let that go then.
    letGoUntil.current = releasesFocus && !open && picked ? performance.now() + 1000 : 0;
  };
  const focused = () => {
    if (performance.now() > letGoUntil.current) return;
    letGoUntil.current = 0;
    trigger.current?.blur();
  };
  return (
    <AriaSelect
      {...props}
      onOpenChange={openChanged}
      className={withClass(field({ layout }), className)}
    >
      {label && <Label className={labelStyle}>{label}</Label>}
      <AriaButton ref={trigger} className={selectTrigger} onFocus={focused}>
        <SelectValue className={selectValue} />
        <span className={chevron} aria-hidden>
          <ChevronIcon />
        </span>
      </AriaButton>
      <Help description={description} errorMessage={errorMessage} />
      <Popover
        placement="bottom start"
        style={{ minWidth: "var(--trigger-width)" }}
        onPointerUp={() => (byPointer.current = true)}
      >
        {searchable ? (
          <ChoiceFilter>
            <ListBox
              className={`${menu} ${filterCss.results}`}
              autoFocus={false}
              renderEmptyState={() => <div className={filterCss.empty}>No matches</div>}
            >
              {children}
            </ListBox>
          </ChoiceFilter>
        ) : (
          <ListBox className={menu}>{children}</ListBox>
        )}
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
        <AriaButton className={groupButton}>
          <span className={chevron} aria-hidden>
            <ChevronIcon />
          </span>
        </AriaButton>
      </Group>
      <Help description={description} errorMessage={errorMessage} />
      <Popover placement="bottom start" style={{ minWidth: "var(--trigger-width)" }}>
        <ListBox className={menu}>{children}</ListBox>
      </Popover>
    </AriaComboBox>
  );
}

export type TextAreaProps = AriaTextFieldProps &
  FieldParts & { placeholder?: string; rows?: number };

/** A text field of several lines. */
export function TextArea({
  label,
  description,
  errorMessage,
  layout,
  placeholder,
  rows,
  className,
  ...props
}: TextAreaProps) {
  return (
    <AriaTextField {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <AriaTextArea className={textArea} placeholder={placeholder} rows={rows} />
      <Help description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}

export type SearchFieldProps = AriaSearchFieldProps & FieldParts & { placeholder?: string };

/** A search box: Escape or the clear button empties it. Inside an Autocomplete, it filters. */
export function SearchField({
  label,
  description,
  errorMessage,
  layout,
  placeholder,
  className,
  ...props
}: SearchFieldProps) {
  return (
    <AriaSearchField {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <Group className={inputGroup}>
        <span className={searchIcon} aria-hidden>
          {/* A magnifier drawn at the font's size: the ⌕ glyph sat small and low. */}
          <Icon nodes={lucideNodes.search} style={{ display: "block" }} />
        </span>
        <Input className={groupedInput} placeholder={placeholder} />
        <AriaButton className={searchClear}>×</AriaButton>
      </Group>
      <Help description={description} errorMessage={errorMessage} />
    </AriaSearchField>
  );
}

export type TokenFieldProps<T extends TokenFieldValue> = Omit<AriaTokenFieldProps<T>, "children"> &
  FieldParts & {
    /** How each token shows; its text, by default. */
    renderToken?: (text: string, value: unknown) => ReactNode;
  };

/**
 * Text with inline tokens: tags, mentions, structured search. What becomes a
 * token is the value's: subclass TokenFieldValue and override `tokenize`.
 */
export function TokenField<T extends TokenFieldValue>({
  label,
  description,
  errorMessage,
  layout,
  renderToken,
  className,
  ...props
}: TokenFieldProps<T>) {
  return (
    <AriaTokenField {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <TokenInput className={tokenInput}>
        {(segment) => (
          <Token>{renderToken ? renderToken(segment.text, segment.value) : segment.text}</Token>
        )}
      </TokenInput>
      <Help description={description} errorMessage={errorMessage} />
    </AriaTokenField>
  );
}

export function Token({ className, ...props }: TokenProps) {
  return <AriaToken {...props} className={withClass(tokenStyle, className)} />;
}

/** A form: native submission and validation, its fields in a column. */
export function Form({ className, ...props }: FormProps) {
  return <AriaForm {...props} className={className ? `${formStyle} ${className}` : formStyle} />;
}
