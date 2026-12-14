import { button } from "@membrillo/design/styles/button";
import {
  calendar,
  calendarCell,
  calendarGrid,
  calendarHeader,
  calendarHeaderCell,
  calendarHeading,
  dateGroup,
  dateInput,
  dateSegment,
  dateSegments,
  dateSpacer,
  rangeCalendar,
} from "@membrillo/design/styles/date";
import {
  chevron,
  field,
  groupButton,
  label as labelStyle,
  type FieldVariants,
} from "@membrillo/design/styles/field";
import { popoverPadding } from "@membrillo/design/styles/popover";
import {
  Button as AriaButton,
  Calendar as AriaCalendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  DateField as AriaDateField,
  DateInput,
  DatePicker as AriaDatePicker,
  DateRangePicker as AriaDateRangePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  Label,
  RangeCalendar as AriaRangeCalendar,
  TimeField as AriaTimeField,
  type CalendarProps as AriaCalendarProps,
  type DateFieldProps as AriaDateFieldProps,
  type DatePickerProps as AriaDatePickerProps,
  type DateRangePickerProps as AriaDateRangePickerProps,
  type DateValue,
  type RangeCalendarProps as AriaRangeCalendarProps,
  type TimeFieldProps as AriaTimeFieldProps,
  type TimeValue,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";
import { Help, type FieldParts } from "./fields.tsx";
import { ChevronIcon } from "../navigation/navigation.tsx";
import { Popover } from "../overlays/popover.tsx";

type Layout = NonNullable<NonNullable<FieldVariants>["layout"]>;

const segments = (slot?: "start" | "end") => (
  <DateInput slot={slot} className={dateSegments}>
    {(segment) => <DateSegment segment={segment} className={dateSegment} />}
  </DateInput>
);

export type DateFieldProps<T extends DateValue> = AriaDateFieldProps<T> & FieldParts;

/** A date typed segment by segment: arrows step each part, digits fill it. */
export function DateField<T extends DateValue>({
  label,
  description,
  errorMessage,
  layout,
  className,
  ...props
}: DateFieldProps<T>) {
  return (
    <AriaDateField {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <DateInput className={dateInput}>
        {(segment) => <DateSegment segment={segment} className={dateSegment} />}
      </DateInput>
      <Help description={description} errorMessage={errorMessage} />
    </AriaDateField>
  );
}

export type TimeFieldProps<T extends TimeValue> = AriaTimeFieldProps<T> & FieldParts;

export function TimeField<T extends TimeValue>({
  label,
  description,
  errorMessage,
  layout,
  className,
  ...props
}: TimeFieldProps<T>) {
  return (
    <AriaTimeField {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <DateInput className={dateInput}>
        {(segment) => <DateSegment segment={segment} className={dateSegment} />}
      </DateInput>
      <Help description={description} errorMessage={errorMessage} />
    </AriaTimeField>
  );
}

const navButton = button({ intent: "ghost", size: "sm", iconOnly: true });

function CalendarBody() {
  return (
    <>
      <header className={calendarHeader}>
        <AriaButton slot="previous" className={navButton}>
          ‹
        </AriaButton>
        <Heading className={calendarHeading} />
        <AriaButton slot="next" className={navButton}>
          ›
        </AriaButton>
      </header>
      <CalendarGrid className={calendarGrid}>
        <CalendarGridHeader>
          {(day) => <CalendarHeaderCell className={calendarHeaderCell}>{day}</CalendarHeaderCell>}
        </CalendarGridHeader>
        <CalendarGridBody>
          {(date) => <CalendarCell date={date} className={calendarCell} />}
        </CalendarGridBody>
      </CalendarGrid>
    </>
  );
}

/** A month of days to pick one from. */
export function Calendar<T extends DateValue>({ className, ...props }: AriaCalendarProps<T>) {
  return (
    <AriaCalendar {...props} className={withClass(calendar, className)}>
      <CalendarBody />
    </AriaCalendar>
  );
}

/** A month of days to pick a start and an end from. */
export function RangeCalendar<T extends DateValue>({
  className,
  ...props
}: AriaRangeCalendarProps<T>) {
  return (
    <AriaRangeCalendar {...props} className={withClass(`${calendar} ${rangeCalendar}`, className)}>
      <CalendarBody />
    </AriaRangeCalendar>
  );
}

const dialogStyle = { padding: popoverPadding, outline: "none" };

const opener = (
  <>
    <span className={dateSpacer} />
    <AriaButton className={groupButton} aria-label="Open calendar">
      <span className={chevron} aria-hidden>
        <ChevronIcon />
      </span>
    </AriaButton>
  </>
);

export type DatePickerProps<T extends DateValue> = AriaDatePickerProps<T> &
  FieldParts & { layout?: Layout };

/** A date field with a calendar in a popover. */
export function DatePicker<T extends DateValue>({
  label,
  description,
  errorMessage,
  layout,
  className,
  ...props
}: DatePickerProps<T>) {
  return (
    <AriaDatePicker {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <Group className={dateGroup}>
        {segments()}
        {opener}
      </Group>
      <Help description={description} errorMessage={errorMessage} />
      <Popover placement="bottom start">
        <Dialog style={dialogStyle}>
          <Calendar />
        </Dialog>
      </Popover>
    </AriaDatePicker>
  );
}

export type DateRangePickerProps<T extends DateValue> = AriaDateRangePickerProps<T> &
  FieldParts & { layout?: Layout };

/** Two dates, a start and an end, with a range calendar in a popover. */
export function DateRangePicker<T extends DateValue>({
  label,
  description,
  errorMessage,
  layout,
  className,
  ...props
}: DateRangePickerProps<T>) {
  return (
    <AriaDateRangePicker {...props} className={withClass(field({ layout }), className)}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <Group className={dateGroup}>
        {segments("start")}
        <span aria-hidden style={{ paddingInline: 4 }}>
          –
        </span>
        {segments("end")}
        {opener}
      </Group>
      <Help description={description} errorMessage={errorMessage} />
      <Popover placement="bottom start">
        <Dialog style={dialogStyle}>
          <RangeCalendar />
        </Dialog>
      </Popover>
    </AriaDateRangePicker>
  );
}
