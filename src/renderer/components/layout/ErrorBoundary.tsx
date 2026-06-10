import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    // Force navigate to dashboard
    window.location.hash = '#/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full animate-fade-in p-8">
          <div className="w-16 h-16 rounded-2xl bg-danger/10 flex items-center justify-center mb-6">
            <AlertTriangle size={32} className="text-danger" />
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
            {this.props.fallbackTitle || 'Something went wrong'}
          </h2>
          <p className="text-sm text-center max-w-md mb-2" style={{ color: 'var(--color-text-secondary)' }}>
            An unexpected error occurred while loading this page. You can try reloading or go back to the Dashboard.
          </p>
          {this.state.error && (
            <p className="text-xs font-mono text-center max-w-lg mb-6 px-4 py-2 rounded-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
              {this.state.error.message}
            </p>
          )}
          <div className="flex gap-3">
            <button
              onClick={this.handleReload}
              className="btn-primary flex items-center gap-2"
            >
              <RefreshCw size={16} />
              Retry
            </button>
            <button
              onClick={this.handleGoHome}
              className="btn-secondary flex items-center gap-2"
            >
              <Home size={16} />
              Go to Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
