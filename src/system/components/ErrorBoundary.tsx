import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('❌ ErrorBoundary caught error:', error);
    console.error('Component stack:', errorInfo.componentStack);
    // #region agent log
    fetch('http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'028736'},body:JSON.stringify({sessionId:'028736',location:'ErrorBoundary.tsx:componentDidCatch',message:'React error boundary caught',data:{errorMessage:error?.message,componentStack:errorInfo?.componentStack?.slice(0,500)},hypothesisId:'E',timestamp:Date.now()})}).catch(()=>{});
    // #endregion
  }

  handleRefresh = (): void => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-gradient-to-br from-red-900 via-red-800 to-red-900 flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
             <div className="absolute top-10 left-10 w-40 h-40 bg-red-500 opacity-10 rounded-full blur-3xl"></div>
             <div className="absolute bottom-10 right-10 w-40 h-40 bg-orange-500 opacity-10 rounded-full blur-3xl"></div>
          </div>

          <div className="relative z-10 text-center space-y-3 max-w-md px-6">
            <div className="flex justify-center">
              <AlertTriangle size={64} className="text-red-300" />
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-red-200">Errore Inaspettato</h2>
              <p className="text-red-100 text-sm">
                Qualcosa è andato storto nell'applicazione
              </p>
            </div>

            <div className="bg-red-950 border border-red-700 rounded-lg p-4 text-left space-y-2 max-h-40 overflow-y-auto">
              <p className="text-xs text-red-300 font-mono break-words">
                {this.state.error?.message || 'Errore sconosciuto'}
              </p>
              {process.env.NODE_ENV === 'development' && (
                <details className="text-xs text-red-400">
                  <summary className="cursor-pointer hover:text-red-300">Stack trace</summary>
                  <pre className="mt-2 text-xs overflow-auto max-h-32">
                    {this.state.error?.stack}
                  </pre>
                </details>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={this.handleRefresh}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw size={16} />
                Riprova
              </button>
              <button
                onClick={this.handleReload}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
               >
                 Ricarica
              </button>
            </div>

            <p className="text-xs text-red-300">
              Se il problema persiste, contatta il supporto tecnico
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
