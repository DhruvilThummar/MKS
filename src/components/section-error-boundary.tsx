"use client";

import React from "react";

type State = {
  hasError: boolean;
};

/**
 * Isolates failures in interactive UI sections so an error in one widget
 * falls back cleanly with a retry trigger instead of crashing the whole route.
 */
export class SectionErrorBoundary extends React.Component<
  {
    sectionName?: string;
    children: React.ReactNode;
  },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error(
      `[section-error:${this.props.sectionName ?? "section"}]`,
      error.message,
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-8 max-w-2xl border border-border bg-surface-alt px-5 py-6 text-center text-xs"
        >
          <p className="font-medium uppercase tracking-[0.14em] text-text">
            {this.props.sectionName
              ? `${this.props.sectionName} could not render`
              : "This section could not render"}
          </p>
          <p className="mt-2 text-text-muted">
            The rest of the page remains available.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mks-btn-outline mt-4 min-h-9 px-4 text-[11px] uppercase tracking-[0.12em]"
          >
            Retry section
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
