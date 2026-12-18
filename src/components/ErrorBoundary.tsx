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

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090F] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#151521] border border-white/10 p-6 text-center space-y-4">
            <h1 className="font-display font-bold text-xl">Something went wrong</h1>
            <p className="text-sm text-slate-400 break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold"
            >
              Reload Music World
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
