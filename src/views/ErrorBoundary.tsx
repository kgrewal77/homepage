import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportError } from "../helpers/errorReporting.ts";

interface Props {
  children: ReactNode;
  text: { title: string; body: string; reload: string };
}

export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError({
      kind: "render",
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack ?? undefined,
    });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { text } = this.props;
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-serif text-3xl">{text.title}</h1>
        <p className="mt-3 text-muted">{text.body}</p>
        <button
          type="button"
          onClick={() => location.reload()}
          className="mt-6 rounded-full border border-line px-5 py-2 hover:border-accent"
        >
          {text.reload}
        </button>
      </main>
    );
  }
}
