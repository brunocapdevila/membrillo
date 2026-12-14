/**
 * An app's whole page, inside a boundary: what throws past every panel's own (the shell, a
 * provider, a page with no panels) no longer leaves the page blank. In its place, what stopped,
 * what was thrown and a Reload; `onError` tells the app, and React logs it too. Put it at the
 * root, inside `StrictMode`, round everything else.
 */
import { Button } from "@membrillo/ui";
import { Component, type ErrorInfo, type ReactNode } from "react";
import * as css from "./app-boundary.css.ts";
import { said } from "./panel-boundary.tsx";

interface Props {
  /** What the app is called on screen: "Genome Studio stopped working." */
  name: string;
  onError?: ((error: unknown, info: ErrorInfo) => void) | undefined;
  /** What Reload does: the page loaded again, unless the app says otherwise (a test). */
  reload?: () => void;
  children?: ReactNode;
}

export class AppBoundary extends Component<Props, { error: unknown; failed: boolean }> {
  override state = { error: undefined as unknown, failed: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, failed: true };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    this.props.onError?.(error, info);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    const reload = this.props.reload ?? (() => location.reload());
    return (
      <main role="alert" className={css.page} data-app-failed="">
        <div className={css.card}>
          <h1 className={css.heading}>{this.props.name} stopped working.</h1>
          <p className={css.message}>{said(this.state.error)}</p>
          <p className={css.note}>Reloading the page starts it again.</p>
          <Button intent="primary" onPress={reload}>
            Reload
          </Button>
        </div>
      </main>
    );
  }
}
