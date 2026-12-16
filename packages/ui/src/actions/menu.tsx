import {
  menu,
  menuCheck,
  menuDescription,
  menuHeader,
  menuItem,
  menuLabel,
  menuLabelStacked,
  menuSeparator,
  menuKey,
  menuTrailing,
} from "@membrillo/design/styles/menu";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Header,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuSection as AriaMenuSection,
  Separator,
  SubmenuTrigger as AriaSubmenuTrigger,
  Text,
  type MenuItemProps as AriaMenuItemProps,
  type MenuProps,
  type MenuSectionProps as AriaMenuSectionProps,
  type SubmenuTriggerProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";
import { ChoiceFilter } from "../inputs/choice-filter.tsx";
import * as filterCss from "@membrillo/design/styles/choice-filter";
import { Popover } from "../overlays/popover.tsx";
import { Icon } from "../icons/icon.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";
import { keysOf } from "./menu-keys.ts";

export { MenuTrigger } from "react-aria-components";

/**
 * The enclosing menu's action. React Aria does not pass `onAction` on to
 * submenus, so a submenu inherits it from here unless it has its own.
 */
const MenuAction = createContext<MenuProps<never>["onAction"]>(undefined);

/** A menu: arrow keys, typeahead, submenus and selection come from React Aria. */
export function Menu<T extends object>({ className, onAction, ...props }: MenuProps<T>) {
  // An inherited handler was written for the parent menu's items: a submenu's
  // items are typed by their own menu, so the value's type cannot be checked.
  const inherited = useContext(MenuAction) as MenuProps<T>["onAction"];
  const action = onAction ?? inherited;
  return (
    <MenuAction.Provider value={action}>
      <AriaMenu {...props} onAction={action} className={withClass(menu, className)} />
    </MenuAction.Provider>
  );
}

/** A choice menu with a focused quick filter above its scrollable results. */
export function SearchMenu<T extends object>({
  filterLabel,
  className,
  ...props
}: MenuProps<T> & { filterLabel?: string }) {
  return (
    <ChoiceFilter label={filterLabel}>
      <Menu
        {...props}
        autoFocus={false}
        className={withClass(filterCss.results, className)}
        renderEmptyState={() => <div className={filterCss.empty}>No matches</div>}
      />
    </ChoiceFilter>
  );
}

export interface MenuItemProps<T> extends Omit<AriaMenuItemProps<T>, "children"> {
  children: ReactNode;
  /** A keyboard shortcut shown at the end, such as "⌘S". */
  shortcut?: string;
  /** A second, muted line under the label, read out as the item's description. */
  description?: ReactNode;
  /**
   * Told when it becomes, or stops being, the highlighted item: by keys, by the pointer, or by
   * a search field's virtual focus (a palette's), which fires no focus event on the item; and
   * told it is not when it goes while highlighted (filtered out).
   */
  onHighlightChange?: (highlighted: boolean) => void;
}

/** Tells `onChange` when `highlighted` changes, not on the first render. */
function Highlight({
  highlighted,
  onChange,
}: {
  highlighted: boolean;
  onChange: (highlighted: boolean) => void;
}) {
  const told = useRef(highlighted);
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    if (told.current === highlighted) return;
    told.current = highlighted;
    latest.current(highlighted);
  }, [highlighted]);
  // Highlighted from the start (a menu opening on it): told once. Gone while highlighted
  // (a search filtering it out): told it no longer is.
  useEffect(() => {
    if (told.current) latest.current(true);
    return () => {
      if (told.current) latest.current(false);
    };
  }, []);
  return null;
}

/** An item: its label (and a description under it), a check when selectable, a shortcut or a chevron when it opens a submenu. */
export function MenuItem<T extends object>({
  children,
  shortcut,
  description,
  className,
  textValue,
  onHighlightChange,
  ...props
}: MenuItemProps<T>) {
  return (
    <AriaMenuItem
      {...props}
      textValue={textValue ?? (typeof children === "string" ? children : undefined)}
      className={withClass(menuItem, className)}
    >
      {({ hasSubmenu, isSelected, selectionMode, isFocused }) => (
        <>
          {onHighlightChange && <Highlight highlighted={isFocused} onChange={onHighlightChange} />}
          {selectionMode !== "none" && (
            <span className={menuCheck} aria-hidden>
              {isSelected ? (selectionMode === "single" ? "●" : "✓") : ""}
            </span>
          )}
          {description ? (
            <span className={menuLabelStacked}>
              <Text slot="label">{children}</Text>
              <Text slot="description" className={menuDescription}>
                {description}
              </Text>
            </span>
          ) : (
            <span className={menuLabel}>{children}</span>
          )}
          {hasSubmenu ? (
            <span className={menuTrailing} aria-hidden>
              <Icon nodes={lucideNodes["chevron-right"]} />
            </span>
          ) : (
            shortcut && (
              <kbd className={menuTrailing}>
                {keysOf(shortcut).map((key, index) => (
                  <span key={index} className={menuKey}>
                    {key}
                  </span>
                ))}
              </kbd>
            )
          )}
        </>
      )}
    </AriaMenuItem>
  );
}

export interface MenuSectionProps<T> extends Omit<AriaMenuSectionProps<T>, "children"> {
  title?: string;
  children: ReactNode;
}

/** A group of items under an optional header. */
export function MenuSection<T extends object>({ title, children, ...props }: MenuSectionProps<T>) {
  return (
    <AriaMenuSection {...props}>
      {title && <Header className={menuHeader}>{title}</Header>}
      {children}
    </AriaMenuSection>
  );
}

export function MenuSeparator() {
  return <Separator className={menuSeparator} />;
}

/**
 * A submenu: the item that opens it, then the menu it opens, its first item
 * level with the item that opened it (see the popover recipe).
 */
export function Submenu({
  trigger,
  children,
  ...props
}: Omit<SubmenuTriggerProps, "children"> & { trigger: ReactElement; children: ReactNode }) {
  return (
    <AriaSubmenuTrigger {...props}>
      {trigger}
      <Popover offset={0}>
        <Menu>{children}</Menu>
      </Popover>
    </AriaSubmenuTrigger>
  );
}
