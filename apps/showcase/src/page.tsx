import type { ReactNode } from "react";
import * as css from "./app.css.ts";

/** A page of the showcase: its title, what it is about, then its examples. */
export function Page({
  title,
  lead,
  children,
}: {
  title: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className={css.pageHead}>
        <h1 className={css.title}>{title}</h1>
        <p className={css.lead}>{lead}</p>
      </header>
      {children}
    </>
  );
}

const stages = {
  row: css.stageRow,
  column: css.stageColumn,
  columns: css.stageColumns,
  fill: css.stageFill,
};

/**
 * One example: a title, a line on what to try, and the stage it is shown on: a row that wraps, a column, columns,
 * or the whole stage for a wide one (a table, a split view).
 */
export function Example({
  title,
  note,
  layout = "row",
  children,
}: {
  title: string;
  note?: ReactNode;
  layout?: keyof typeof stages;
  children: ReactNode;
}) {
  return (
    <section className={css.example} aria-label={title}>
      <div className={css.exampleHead}>
        <h2 className={css.exampleTitle}>{title}</h2>
        {note && <p className={css.note}>{note}</p>}
      </div>
      <div className={stages[layout]}>{children}</div>
    </section>
  );
}
