import { button } from "@membrillo/design/styles/button";
import {
  cell,
  column,
  columnContent,
  columnResizer,
  emptyState,
  gridList,
  gridListItem,
  listBox,
  listBoxItem,
  row,
  sortIndicator,
  table,
  tableContainer,
  tableHeader,
  tag,
  tagGroup,
  tagList,
  tagRemove,
} from "@membrillo/design/styles/collection";
import {
  description as descriptionStyle,
  errorText,
  label as labelStyle,
} from "@membrillo/design/styles/field";
import { menuHeader } from "@membrillo/design/styles/menu";
import type { ReactNode } from "react";
import {
  Button as AriaButton,
  Cell as AriaCell,
  Collection,
  Column as AriaColumn,
  ColumnResizer,
  GridList as AriaGridList,
  GridListItem as AriaGridListItem,
  Header,
  Label,
  ListBox as AriaListBox,
  ListBoxItem as AriaListBoxItem,
  ListBoxSection as AriaListBoxSection,
  ResizableTableContainer,
  Row as AriaRow,
  Table as AriaTable,
  TableBody as AriaTableBody,
  TableHeader as AriaTableHeader,
  Tag as AriaTag,
  TagGroup as AriaTagGroup,
  TagList,
  Text,
  useTableOptions,
  type CellProps,
  type ColumnProps,
  type GridListItemProps,
  type GridListProps,
  type ListBoxItemProps,
  type ListBoxProps,
  type ListBoxSectionProps,
  type ResizableTableContainerProps,
  type RowProps,
  type TableBodyProps,
  type TableHeaderProps,
  type TableProps,
  type TagGroupProps as AriaTagGroupProps,
  type TagListProps,
  type TagProps,
} from "react-aria-components";
import { Checkbox } from "../inputs/choices.tsx";
import { withClass } from "../look/class-names.ts";

const empty = () => <div className={emptyState}>Nothing here</div>;

/** A list on the page to pick from; in a popover, Select and ComboBox use Option. */
/*
 * Lists, grids, tables and trees select as on a desktop by default: a click
 * selects that item alone, Cmd or Shift adds (React Aria's toggle added one
 * per click). A checkbox column still ticks one by one; pass
 * selectionBehavior="toggle" for a list of options to tick. Menus and tag
 * groups tick, as options do.
 */
export function ListBox<T extends object>({ className, ...props }: ListBoxProps<T>) {
  return (
    <AriaListBox
      selectionBehavior="replace"
      renderEmptyState={empty}
      {...props}
      className={withClass(listBox, className)}
    />
  );
}

export function ListBoxItem({
  children,
  ...props
}: Omit<ListBoxItemProps, "children"> & { children: string }) {
  return (
    <AriaListBoxItem {...props} textValue={children} className={listBoxItem}>
      {children}
    </AriaListBoxItem>
  );
}

export function ListBoxSection<T extends object>({
  title,
  children,
  ...props
}: Omit<ListBoxSectionProps<T>, "children"> & { title?: string; children: ReactNode }) {
  return (
    <AriaListBoxSection {...props}>
      {title && <Header className={menuHeader}>{title}</Header>}
      {children}
    </AriaListBoxSection>
  );
}

/** A list whose rows hold controls of their own: files, layers, assets. */
export function GridList<T extends object>({ className, ...props }: GridListProps<T>) {
  return (
    <AriaGridList
      selectionBehavior="replace"
      renderEmptyState={empty}
      {...props}
      className={withClass(gridList, className)}
    />
  );
}

/** A grid list row: a drag handle when the list allows dragging, a checkbox when it toggles. */
export function GridListItem({
  children,
  ...props
}: Omit<GridListItemProps, "children"> & { children: ReactNode }) {
  const text = typeof children === "string" ? children : undefined;
  return (
    <AriaGridListItem textValue={text} {...props} className={gridListItem}>
      {({ selectionMode, selectionBehavior, allowsDragging }) => (
        <>
          {allowsDragging && (
            <AriaButton
              slot="drag"
              className={button({ intent: "ghost", size: "xs", iconOnly: true })}
            >
              ⠿
            </AriaButton>
          )}
          {selectionMode === "multiple" && selectionBehavior === "toggle" && (
            <Checkbox slot="selection" />
          )}
          {children}
        </>
      )}
    </AriaGridListItem>
  );
}

export type TagGroupProps<T extends object> = Omit<AriaTagGroupProps, "children"> &
  Pick<TagListProps<T>, "items" | "children" | "renderEmptyState"> & {
    label?: string;
    description?: string;
    errorMessage?: string;
  };

/** Tags: chips to show, pick or remove, as filters and labels. */
export function TagGroup<T extends object>({
  label,
  description,
  errorMessage,
  items,
  children,
  renderEmptyState,
  className,
  ...props
}: TagGroupProps<T>) {
  return (
    <AriaTagGroup {...props} className={className ? `${tagGroup} ${className}` : tagGroup}>
      {label && <Label className={labelStyle}>{label}</Label>}
      <TagList items={items} renderEmptyState={renderEmptyState} className={tagList}>
        {children}
      </TagList>
      {description && (
        <Text slot="description" className={descriptionStyle}>
          {description}
        </Text>
      )}
      {errorMessage && (
        <Text slot="errorMessage" className={errorText}>
          {errorMessage}
        </Text>
      )}
    </AriaTagGroup>
  );
}

export function Tag({
  children,
  className,
  ...props
}: Omit<TagProps, "children"> & { children: string }) {
  return (
    <AriaTag {...props} textValue={children} className={withClass(tag, className)}>
      {({ allowsRemoving }) => (
        <>
          {children}
          {allowsRemoving && (
            <AriaButton slot="remove" className={tagRemove}>
              ×
            </AriaButton>
          )}
        </>
      )}
    </AriaTag>
  );
}

/** The scrolling box around a table; its columns resize when they allow it. */
export function TableContainer({ className, ...props }: ResizableTableContainerProps) {
  return (
    <ResizableTableContainer
      {...props}
      className={className ? `${tableContainer} ${className}` : tableContainer}
    />
  );
}

export function Table({ className, ...props }: TableProps) {
  return (
    <AriaTable selectionBehavior="replace" {...props} className={withClass(table, className)} />
  );
}

/** The header row: a select-all checkbox and a drag column come first when the table has them. */
export function TableHeader<T extends object>({
  columns,
  children,
  className,
  ...props
}: TableHeaderProps<T>) {
  const { selectionBehavior, selectionMode, allowsDragging } = useTableOptions();
  return (
    <AriaTableHeader {...props} className={withClass(tableHeader, className)}>
      {allowsDragging && <AriaColumn width={28} minWidth={28} className={column} />}
      {selectionBehavior === "toggle" && (
        <AriaColumn width={32} minWidth={32} className={column}>
          {selectionMode === "multiple" && <Checkbox slot="selection" />}
        </AriaColumn>
      )}
      <Collection items={columns}>{children}</Collection>
    </AriaTableHeader>
  );
}

/** A column heading: its label, an arrow when sorted, a resizer when `allowsResizing`. */
export function Column({
  children,
  allowsResizing = false,
  className,
  ...props
}: Omit<ColumnProps, "children"> & { children: ReactNode; allowsResizing?: boolean }) {
  return (
    <AriaColumn {...props} className={withClass(column, className)}>
      {({ allowsSorting, sortDirection }) => (
        <div className={columnContent}>
          <span>{children}</span>
          {allowsSorting && (
            <span className={sortIndicator} aria-hidden>
              {sortDirection === "ascending" ? "▲" : sortDirection === "descending" ? "▼" : ""}
            </span>
          )}
          {allowsResizing && <ColumnResizer className={columnResizer} />}
        </div>
      )}
    </AriaColumn>
  );
}

export function TableBody<T extends object>(props: TableBodyProps<T>) {
  return <AriaTableBody renderEmptyState={empty} {...props} />;
}

/** A row: a drag handle and a checkbox cell first when the table has them. */
export function Row<T extends object>({ id, columns, children, className, ...props }: RowProps<T>) {
  const { selectionBehavior, allowsDragging } = useTableOptions();
  return (
    <AriaRow id={id} {...props} className={withClass(row, className)}>
      {allowsDragging && (
        <AriaCell className={cell}>
          <AriaButton
            slot="drag"
            className={button({ intent: "ghost", size: "xs", iconOnly: true })}
          >
            ⠿
          </AriaButton>
        </AriaCell>
      )}
      {selectionBehavior === "toggle" && (
        <AriaCell className={cell}>
          <Checkbox slot="selection" />
        </AriaCell>
      )}
      <Collection items={columns}>{children}</Collection>
    </AriaRow>
  );
}

export function Cell({ className, ...props }: CellProps) {
  return <AriaCell {...props} className={withClass(cell, className)} />;
}
