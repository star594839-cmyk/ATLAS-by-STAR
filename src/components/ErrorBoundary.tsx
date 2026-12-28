import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ATLAS ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4F3EF] px-6 text-[#0B0E14] dark:bg-[#070A0F] dark:text-[#F4F3EF]">
          <div className="w-full max-w-md rounded-2xl border border-black/10 bg-[#FAF9F6] p-8 text-center dark:border-white/15 dark:bg-[#0B0F17]">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#001C55] uppercase dark:text-[#60A5FA]">
              ATLAS by STAR
            </p>
            <h1 className="mt-3 font-display text-2xl font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
              Please reload the page to reconnect to the live database.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-[#001C55] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:opacity-90 dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
