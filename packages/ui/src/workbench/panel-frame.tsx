/**
 * A dock panel's help and its frame. The help is a "?" in the panel's tab
 * strip (its `PanelSpec.actions`), opening a popover saying what the panel
 * shows, what to try and what to see; the frame holds the panel's bar (its
 * own controls) over its body.
 */
import { Button, DialogBody, DialogTrigger, Popover } from "../index.ts";
import { Fragment, type ReactNode } from "react";
import * as css from "@membrillo/design/styles/workbench-panel-frame";

export interface PanelHelpText {
  /** What the panel shows. */
  shows: string;
  /** What to try there, and what you should see. */
  tries: readonly { try: string; see: string }[];
}

export function PanelHelp({ panel, text }: { panel: string; text: PanelHelpText }) {
  return (
    <DialogTrigger>
      <Button size="xs" intent="ghost" iconOnly aria-label={`About ${panel}`}>
        ?
      </Button>
      <Popover placement="bottom end">
        <DialogBody title={panel} className={css.help}>
          <p>{text.shows}</p>
          <dl>
            {text.tries.map((one) => (
              <Fragment key={one.try}>
                <dt>{one.try}</dt>
                <dd>{one.see}</dd>
              </Fragment>
            ))}
          </dl>
        </DialogBody>
      </Popover>
    </DialogTrigger>
  );
}

/** A panel: its bar (controls, then `end`) over its body. */
export function PanelFrame({
  label,
  controls,
  end,
  children,
  bodyless,
}: {
  label: string;
  controls?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
  /** The children fill the panel (its height too), without the body's padding. */
  bodyless?: boolean;
}) {
  return (
    <section className={bodyless ? `${css.panel} ${css.panelFill}` : css.panel} aria-label={label}>
      {(controls || end) && (
        <div className={css.bar}>
          {controls}
          {end && <div className={css.barEnd}>{end}</div>}
        </div>
      )}
      {bodyless ? children : <PanelBody>{children}</PanelBody>}
    </section>
  );
}

/** The frame's body, for a `bodyless` panel that pads one part of what it holds. */
export function PanelBody({ children }: { children: ReactNode }) {
  return <div className={css.body}>{children}</div>;
}
