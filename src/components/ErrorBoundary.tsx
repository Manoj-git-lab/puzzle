import React from 'react';
import { attemptChunkReloadOnce, clearChunkReloadFlag, isChunkLoadError } from '../lib/lazyWithRetry';
import { GlassButton } from './UI';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('RouteRiddle boundary caught error:', error);
    if (isChunkLoadError(error)) {
      attemptChunkReloadOnce();
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F9FF] dark:bg-[#080D1B]">
        <div className="max-w-md w-full rr-glass-modal rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#102447] dark:text-[#F5F7FF]">
            Oops — something went wrong
          </h1>
          <p className="text-sm text-[#4A5D7A] dark:text-[#A6B1C8] leading-relaxed">
            RouteRiddle hit a quick snag. Refreshing the page should bring you right back to your adventure.
          </p>
          <GlassButton
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              clearChunkReloadFlag();
              window.location.reload();
            }}
          >
            Reload Game
          </GlassButton>
        </div>
      </div>
    );
  }
}
