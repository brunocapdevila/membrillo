import {
  checkbox,
  choice,
  choiceGroup,
  radio,
  switchThumb,
  switchTrack,
} from "@membrillo/design/styles/choice";
import {
  description as descriptionStyle,
  errorText,
  label as labelStyle,
} from "@membrillo/design/styles/field";
import type { ReactNode } from "react";
import {
  Checkbox as AriaCheckbox,
  CheckboxGroup as AriaCheckboxGroup,
  FieldError,
  Label,
  Radio as AriaRadio,
  RadioGroup as AriaRadioGroup,
  Switch as AriaSwitch,
  Text,
  type CheckboxGroupProps as AriaCheckboxGroupProps,
  type CheckboxProps,
  type RadioGroupProps as AriaRadioGroupProps,
  type RadioProps,
  type SwitchProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";

export function Checkbox({
  children,
  className,
  ...props
}: Omit<CheckboxProps, "children"> & { children?: ReactNode }) {
  return (
    <AriaCheckbox {...props} className={withClass(choice, className)}>
      {({ isIndeterminate, isSelected }) => (
        <>
          <span className={checkbox} aria-hidden>
            {isIndeterminate ? "–" : isSelected ? "✓" : ""}
          </span>
          {children}
        </>
      )}
    </AriaCheckbox>
  );
}

export function Switch({
  children,
  className,
  ...props
}: Omit<SwitchProps, "children"> & { children?: ReactNode }) {
  return (
    <AriaSwitch {...props} className={withClass(choice, className)}>
      <span className={switchTrack} aria-hidden>
        <span className={switchThumb} />
      </span>
      {children}
    </AriaSwitch>
  );
}

export type RadioGroupProps = Omit<AriaRadioGroupProps, "children"> & {
  label?: string;
  children: ReactNode;
};

export function RadioGroup({ label, children, className, ...props }: RadioGroupProps) {
  return (
    <AriaRadioGroup {...props} className={withClass(choiceGroup, className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      {children}
    </AriaRadioGroup>
  );
}

export function Radio({
  children,
  className,
  ...props
}: Omit<RadioProps, "children"> & { children?: ReactNode }) {
  return (
    <AriaRadio {...props} className={withClass(choice, className)}>
      <span className={radio} aria-hidden />
      {children}
    </AriaRadio>
  );
}

export type CheckboxGroupProps = Omit<AriaCheckboxGroupProps, "children"> & {
  label?: string;
  description?: string;
  errorMessage?: string;
  children: ReactNode;
};

/** Several checkboxes with one label and one value: the set of those checked. */
export function CheckboxGroup({
  label,
  description,
  errorMessage,
  children,
  className,
  ...props
}: CheckboxGroupProps) {
  return (
    <AriaCheckboxGroup {...props} className={withClass(choiceGroup, className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      {children}
      {description && (
        <Text slot="description" className={descriptionStyle}>
          {description}
        </Text>
      )}
      <FieldError className={errorText}>{errorMessage}</FieldError>
    </AriaCheckboxGroup>
  );
}
