// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Website render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-white text-slate-900 p-8 font-sans">
          <h1 className="text-2xl font-bold mb-2">RE: Flaxel</h1>
          <p className="text-slate-600 mb-4">
             {tr("Si è verificato un errore nel caricamento del sito.")} </p>
          <pre className="bg-slate-50 border border-slate-200 p-4 rounded-lg overflow-auto text-sm text-red-700">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-flexius-gradient text-white rounded-lg hover:opacity-90 transition-opacity"
          >
             {tr("Ricarica pagina")} </button>
        </div>
      );
    }

    return this.props.children;
  }
}
