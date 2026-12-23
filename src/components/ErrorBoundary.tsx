import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center pleat-ivory p-6">
          <div className="max-w-md border border-[#b89036]/40 bg-[#fcfaf6] p-8 text-center shadow-sm">
            <h1 className="font-serif text-3xl text-[#531420]">Something paused</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4f483d]">
              We encountered an unexpected interruption. Please refresh the page to continue exploring AT TRADERS.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 bg-[#531420] px-6 py-2.5 text-xs font-medium tracking-[0.14em] text-[#f8f5ee] uppercase transition-colors hover:bg-[#661a29]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
