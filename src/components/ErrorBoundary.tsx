import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error handled by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center px-4 py-12 text-[#202938]">
          <div className="max-w-md w-full bg-white border border-[#BFC8D2]/80 rounded-lg p-8 text-center space-y-5 shadow-sm">
            <img
              src="/assets/brand/nagar-logo.png"
              alt="NAGAR & COMPANY"
              className="h-12 w-auto mx-auto object-contain"
            />
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-bold text-[#12345A]">
                Something went wrong
              </h1>
              <p className="text-sm text-[#202938]/75 leading-relaxed">
                We ran into an unexpected display error. Reload the page to continue browsing NAGAR &amp; COMPANY wheel rims.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-5 py-2.5 text-sm font-semibold text-[#12345A] border border-[#12345A]/30 hover:border-[#12345A] rounded-md transition-colors"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
