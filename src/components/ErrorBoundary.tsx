import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F8F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2DFD7] rounded-xl p-8 text-center">
            <p className="text-xs uppercase tracking-wider text-[#5C5A54]">Meridian Box Office</p>
            <h1 className="font-display text-2xl font-bold text-[#111110] mt-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5C5A54] mt-3 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
            >
              Return to Box Office
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
