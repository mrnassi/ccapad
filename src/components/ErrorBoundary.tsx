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
    let message = 'Something went wrong while loading this section.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? 'You do not have permission to view or modify this record. Please sign in with an authorised account.'
          : parsed.error;
      }
    } catch {
      message = error.message || message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full bg-white border border-[#E3E0D8] p-8">
            <h2 className="font-display text-2xl font-semibold text-[#171C19] mb-3">
              Unable to load this page
            </h2>
            <p className="text-sm text-[#525C55] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 text-sm font-medium bg-[#134E2E] text-white hover:bg-[#0E3B22] transition-colors cursor-pointer"
            >
              Return to Opportunity Hub
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
