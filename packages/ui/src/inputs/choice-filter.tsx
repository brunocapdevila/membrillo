import { groupedInput, inputGroup } from "@membrillo/design/styles/field";
import type { ReactNode } from "react";
import { useFilter } from "react-aria";
import { Autocomplete, Input, SearchField } from "react-aria-components";
import * as css from "@membrillo/design/styles/choice-filter";

/** A fresh, focused filter each time a choice popover opens; arrows and Enter navigate its collection. */
export function ChoiceFilter({
  children,
  label = "Filter choices",
}: {
  children: ReactNode;
  label?: string;
}) {
  const { contains } = useFilter({ sensitivity: "base" });
  return (
    <Autocomplete filter={contains}>
      <div className={css.choices}>
        <SearchField aria-label={label} autoFocus className={inputGroup}>
          <Input className={groupedInput} placeholder="Filter…" />
        </SearchField>
        {children}
      </div>
    </Autocomplete>
  );
}
