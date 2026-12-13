import { Component } from "react";
import type { ReactNode, ErrorInfo } from "react";

import {
  Activity,
  AlertTriangle,
  RefreshCw,
  Home,
} from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error("DiffPulse rendering error:", error, errorInfo);
    }
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleGoHome = (): void => {
    window.location.assign("/");
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="aurora-background flex min-h-screen flex-col items-center justify-center px-4 py-12">

        {/* Brand */}

        <div className="mb-8 flex items-center gap-3">

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aurora-primary text-white shadow-glass">
            <Activity size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold text-aurora-text">
              DiffPulse
            </h1>

            <p className="text-xs text-aurora-muted">
              Intelligent Code Review
            </p>
          </div>

        </div>

        {/* Error panel */}

        <section
          role="alert"
          className="glass-panel w-full max-w-xl animate-slide-up p-8 text-center sm:p-12"
        >

          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-amber-100 text-amber-600">
            <AlertTriangle size={48} strokeWidth={1.5} />
          </div>

          <h2 className="text-3xl font-extrabold text-aurora-text">
            Something went wrong
          </h2>

          <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-aurora-muted">
            An unexpected error occurred while displaying this page.
            Please reload the application or return to your workspace.
          </p>

          {/* Recovery buttons */}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

            <button
              type="button"
              onClick={this.handleReload}
              className="glass-button flex items-center justify-center gap-2"
            >
              <RefreshCw size={18} />
              Reload application
            </button>

            <button
              type="button"
              onClick={this.handleGoHome}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/50 px-6 py-3 font-semibold text-aurora-text transition hover:bg-white/80"
            >
              <Home size={18} />
              Go to workspace
            </button>

          </div>

          <div className="mt-8 border-t border-white/70 pt-5">

            <p className="text-xs text-aurora-muted">
              Unexpected application error
            </p>

          </div>

        </section>

        <footer className="mt-8 text-center text-xs text-aurora-muted">
          DiffPulse — AI assists. Humans decide.
        </footer>

      </main>
    );
  }
}