import { button } from "@membrillo/design/styles/button";
import { breadcrumb, breadcrumbLink, breadcrumbs, link } from "@membrillo/design/styles/link";
import { tab, tabList, tabPanel, tabs } from "@membrillo/design/styles/tabs";
import {
  disclosure,
  disclosureChevron,
  disclosureGroup,
  disclosurePanel,
  disclosureTrigger,
  kbd,
  separator,
  toggleGroup,
  toolbar,
} from "@membrillo/design/styles/toolbar";
import { useInspectorLook } from "../look/look.ts";
import {
  tree,
  treeActions,
  treeChevron,
  treeItem,
  treeMark,
  treeName,
  treeTrailing,
} from "@membrillo/design/styles/tree";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  Breadcrumb as AriaBreadcrumb,
  Breadcrumbs as AriaBreadcrumbs,
  Button as AriaButton,
  ButtonContext,
  Disclosure as AriaDisclosure,
  DisclosureGroup as AriaDisclosureGroup,
  DisclosurePanel,
  Heading,
  Link as AriaLink,
  NavigationTree as AriaNavigationTree,
  NavigationTreeItem as AriaNavigationTreeItem,
  NavigationTreeItemContent,
  Separator as AriaSeparator,
  Tab as AriaTab,
  TabList as AriaTabList,
  TabListStateContext,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
  ToggleButton as AriaToggleButton,
  ToggleButtonGroup as AriaToggleButtonGroup,
  Toolbar as AriaToolbar,
  Tree as AriaTree,
  TreeItem as AriaTreeItem,
  TreeItemContent,
  type BreadcrumbProps,
  type BreadcrumbsProps,
  type DisclosureGroupProps,
  type DisclosureProps,
  type LinkProps,
  type NavigationTreeItemProps,
  type NavigationTreeProps,
  type SeparatorProps,
  type TabListProps,
  type TabPanelProps,
  type TabProps,
  type TabsProps,
  type ToggleButtonGroupProps,
  type ToggleButtonProps,
  type ToolbarProps,
  type TreeItemProps,
  type TreeProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";
import { revealWithin } from "./reveal.ts";
import { Icon } from "../icons/icon.tsx";
import { lucideNodes } from "../icons/lucide-nodes.ts";

type TabStyle = "line" | "box";
const TabStyleContext = createContext<TabStyle>("line");

/** Tabs: `line` for pages and settings, `box` for documents and dock groups. */
export function Tabs({
  variant = "line",
  className,
  ...props
}: TabsProps & { variant?: TabStyle }) {
  return (
    <TabStyleContext.Provider value={variant}>
      <AriaTabs {...props} className={withClass(tabs, className)} />
    </TabStyleContext.Provider>
  );
}

export function TabList<T extends object>({ className, ...props }: TabListProps<T>) {
  const variant = useContext(TabStyleContext);
  const state = useContext(TabListStateContext);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Programmatic selection (opening a document) must reveal its tab without taking focus, scrolling the
    // list alone: `scrollIntoView` scrolled the page too, down to any tab list below the fold on load.
    const frame = requestAnimationFrame(() => {
      const list = ref.current;
      const selected = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (list && selected) revealWithin(list, selected);
    });
    return () => cancelAnimationFrame(frame);
  }, [state?.selectedKey]);
  return (
    <AriaTabList {...props} ref={ref} className={withClass(tabList({ variant }), className)} />
  );
}

export function Tab({ className, ...props }: TabProps) {
  const variant = useContext(TabStyleContext);
  return <AriaTab {...props} className={withClass(tab({ variant }), className)} />;
}

export function TabPanel({ className, ...props }: TabPanelProps) {
  return <AriaTabPanel {...props} className={withClass(tabPanel, className)} />;
}

export function Toolbar({ className, orientation, ...props }: ToolbarProps) {
  return (
    <AriaToolbar
      {...props}
      orientation={orientation}
      className={withClass(toolbar({ orientation }), className)}
    />
  );
}

export function Separator({ orientation, className, ...props }: SeparatorProps) {
  return (
    <AriaSeparator
      {...props}
      orientation={orientation}
      className={[separator({ orientation }), className].filter(Boolean).join(" ")}
    />
  );
}

/** Toggles joined as a segmented control: one choice of several, or several of several. */
export function ToggleGroup({ className, ...props }: ToggleButtonGroupProps) {
  return <AriaToggleButtonGroup {...props} className={withClass(toggleGroup, className)} />;
}

/** A ghost button that stays pressed while selected: tool choices, view toggles. */
export function Toggle({
  size = "sm",
  iconOnly,
  className,
  ...props
}: ToggleButtonProps & { size?: "xs" | "sm" | "md" | "lg"; iconOnly?: boolean }) {
  return (
    <AriaToggleButton
      {...props}
      className={withClass(button({ intent: "ghost", size, iconOnly }), className)}
    />
  );
}

/** A foldout: a heading that shows and hides a section. */
export function Foldout({
  title,
  children,
  className,
  ...props
}: Omit<DisclosureProps, "children"> & { title: string; children: ReactNode }) {
  return (
    <AriaDisclosure {...props} className={withClass(disclosure, className)}>
      <Heading style={{ margin: 0 }}>
        <AriaButton slot="trigger" className={disclosureTrigger}>
          <span className={disclosureChevron} aria-hidden>
            <ChevronIcon />
          </span>
          {title}
        </AriaButton>
      </Heading>
      <DisclosurePanel className={disclosurePanel}>{children}</DisclosurePanel>
    </AriaDisclosure>
  );
}

/** Foldouts of which one opens at a time, as an accordion; `allowsMultipleExpanded` lifts that. */
export function FoldoutGroup({ className, ...props }: DisclosureGroupProps) {
  return <AriaDisclosureGroup {...props} className={withClass(disclosureGroup, className)} />;
}

/**
 * A tree, its nesting drawn in the app's look (`InspectorLookContext`), as its inspectors draw theirs.
 * `panel`: it is what a panel of the workbench holds, its rows from edge to edge of it and as close
 * as the explorer's; put it in a body with no room of its own at the sides.
 */
export function Tree<T extends object>({
  className,
  panel,
  ...props
}: TreeProps<T> & { panel?: boolean }) {
  const look = useInspectorLook();
  // As on a desktop: a click selects that row alone, ⌘ or Shift adds to the selection.
  return (
    <AriaTree
      selectionBehavior="replace"
      {...props}
      className={withClass(tree, className)}
      data-panel={panel || undefined}
      data-layout={look.layout}
      data-node={look.node}
      data-leaf={look.leaf}
      data-guide={look.guide}
      data-roots={look.roots}
    />
  );
}

/**
 * The fold chevron, drawn centred in its box: it turns a quarter in place when
 * the row opens (the › glyph, off its box's centre, shifted as it turned).
 */
export function ChevronIcon({ style }: { style?: CSSProperties }) {
  return <Icon nodes={lucideNodes["chevron-right"]} size="0.8em" style={style} />;
}

/**
 * What stands at a row's end is no part of the row's own buttons (its chevron, its drag handle).
 * React Aria gives those their props through a context made anew at each draw of the row, and any
 * button under it is drawn again for that: given none, it is drawn for its own changes alone.
 */
const noButtonContext = {};

/**
 * A tree row: chevron when it has children, then its label, then what it
 * says at its end (`trailing`: a count, a time), pushed right; nest
 * TreeItems inside. `label` stands in the title's place (a field renaming
 * the row), the title still its text for typing ahead and assistive tech.
 * `mark` is an icon in its fold's place (its disc, its dot), which folds it still; where the look
 * folds by chevrons it stands after one, as `icon` does. `actions`: buttons over the row's end while
 * it is pointed at, taking no room; one with `data-on` stays.
 */
export function TreeItem({
  title,
  label,
  icon,
  mark,
  trailing,
  actions,
  children,
  className,
  ...props
}: Omit<TreeItemProps, "children" | "textValue"> & {
  title: string;
  label?: ReactNode;
  icon?: ReactNode;
  mark?: ReactNode;
  trailing?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const chevron = useInspectorLook().node === "chevron";
  const marked = mark !== undefined && !chevron;
  return (
    <AriaTreeItem {...props} textValue={title} className={withClass(treeItem, className)}>
      <TreeItemContent>
        {({ hasChildItems }) => (
          <>
            {hasChildItems ? (
              <AriaButton slot="chevron" className={marked ? treeMark : treeChevron}>
                {chevron ? <ChevronIcon /> : mark}
              </AriaButton>
            ) : (
              <span className={marked ? treeMark : treeChevron} aria-hidden>
                {marked && mark}
              </span>
            )}
            {chevron && mark}
            {icon}
            {label ?? <span className={treeName}>{title}</span>}
            {trailing !== undefined && (
              <ButtonContext.Provider value={noButtonContext}>
                <span className={treeTrailing}>{trailing}</span>
              </ButtonContext.Provider>
            )}
            {actions !== undefined && (
              <ButtonContext.Provider value={noButtonContext}>
                <span className={treeActions}>{actions}</span>
              </ButtonContext.Provider>
            )}
          </>
        )}
      </TreeItemContent>
      {children}
    </AriaTreeItem>
  );
}

/** A tree of links for a site's or an app's navigation: the current page is marked. */
export function NavigationTree<T extends object>({ className, ...props }: NavigationTreeProps<T>) {
  return <AriaNavigationTree {...props} className={withClass(tree, className)} />;
}

export function NavigationTreeItem({
  title,
  icon,
  children,
  className,
  ...props
}: Omit<NavigationTreeItemProps, "children" | "textValue"> & {
  title: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <AriaNavigationTreeItem {...props} textValue={title} className={withClass(treeItem, className)}>
      <NavigationTreeItemContent>
        {({ hasChildItems }) => (
          <>
            {hasChildItems ? (
              <AriaButton slot="chevron" className={treeChevron}>
                <ChevronIcon />
              </AriaButton>
            ) : (
              <span className={treeChevron} aria-hidden />
            )}
            {icon}
            <span>{title}</span>
          </>
        )}
      </NavigationTreeItemContent>
      {children}
    </AriaNavigationTreeItem>
  );
}

/** A link: client-side routing goes through React Aria's RouterProvider. */
export function Link({ className, ...props }: LinkProps) {
  return <AriaLink {...props} className={withClass(link, className)} />;
}

export function Breadcrumbs<T extends object>({ className, ...props }: BreadcrumbsProps<T>) {
  return (
    <AriaBreadcrumbs
      {...props}
      className={className ? `${breadcrumbs} ${className}` : breadcrumbs}
    />
  );
}

/** One crumb: a link, or plain text for the current page. */
export function Breadcrumb({
  href,
  children,
  className,
  ...props
}: Omit<BreadcrumbProps, "children"> & { href?: string; children: string }) {
  return (
    <AriaBreadcrumb {...props} className={withClass(breadcrumb, className)}>
      <AriaLink href={href} className={breadcrumbLink}>
        {children}
      </AriaLink>
    </AriaBreadcrumb>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className={kbd}>{children}</kbd>;
}
