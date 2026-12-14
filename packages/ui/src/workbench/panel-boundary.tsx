/**
 * A panel that throws while it is drawn stops alone: in its place, what happened and a "Try
 * again", the rest of the app going on. Every dock panel and floating window is drawn inside one;
 * an app hears what stopped through `onError` (its own reporting), React writes it to the console
 * as well.
 */
import { Button } from "../index.ts";
import { Component, type ErrorInfo, type ReactNode } from "react";
import * as css from "@membrillo/design/styles/workbench-panel-boundary";

/** What an app is told when one of its panels stops. */
export type PanelError = (panel: string, error: unknown, info: ErrorInfo) => void;

interface Props {
  /** The panel's id: given to `onError`. */
  panel: string;
  /** What the panel is called on screen. */
  title: string;
  onError?: PanelError | undefined;
  children?: ReactNode;
}

/**
 * The words of whatever was thrown: an `Error`'s message, or the thing itself as text. Never
 * throwing: a value with no text of its own (no prototype, a `toString` that throws) is named by
 * its kind, or the fallback would throw past the boundary and take the app down after all.
 */
export const said = (error: unknown) => {
  if (error instanceof Error) return error.message || error.name;
  try {
    return String(error);
  } catch {
    return Object.prototype.toString.call(error);
  }
};

export class PanelBoundary extends Component<Props, { error: unknown; failed: boolean }> {
  override state = { error: undefined as unknown, failed: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, failed: true };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    this.props.onError?.(this.props.panel, error, info);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className={css.failed} data-panel-failed={this.props.panel}>
        <p className={css.heading}>{this.props.title} stopped working.</p>
        <p className={css.message}>{said(this.state.error)}</p>
        <Button size="sm" onPress={() => this.setState({ error: undefined, failed: false })}>
          Try again
        </Button>
      </div>
    );
  }
}
