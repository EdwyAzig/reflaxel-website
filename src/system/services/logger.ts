// Logger Service per tracciamento e debugging

export interface LogEvent {
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  data?: any;
  source?: string;
}

class Logger {
  private logs: LogEvent[] = [];
  private maxLogs = 100; // Limita memoria
  private enableConsole = true;
  private enableStorage = true;

  constructor() {
    this.loadLogsFromStorage();
  }

  private log(level: 'info' | 'warn' | 'error' | 'debug', message: string, data?: any) {
    const event: LogEvent = {
      timestamp: new Date(),
      level,
      message,
      data,
      source: this.getStackTrace()
    };

    this.logs.push(event);
    
    // Keep only last N logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Console output
    if (this.enableConsole) {
      const emoji = {
        info: 'ℹ️',
        warn: '⚠️',
        error: '❌',
        debug: '🐛'
      }[level];

      console[level === 'debug' ? 'log' : level](`${emoji} [${this.formatTime(event.timestamp)}] ${message}`, data || '');
    }

    // Save to localStorage
    if (this.enableStorage) {
      this.saveLogsToStorage();
    }

    return event;
  }

  info(message: string, data?: any) {
    return this.log('info', message, data);
  }

  warn(message: string, data?: any) {
    return this.log('warn', message, data);
  }

  error(message: string, data?: any) {
    return this.log('error', message, data);
  }

  debug(message: string, data?: any) {
    return this.log('debug', message, data);
  }

  private getStackTrace(): string {
    try {
      throw new Error();
    } catch (e: any) {
      const stack = e.stack?.split('\n')[3]?.trim() || '';
      return stack.replace(/^at /, '');
    }
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString('it-IT', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit'
    });
  }

  private saveLogsToStorage() {
    try {
      const serialized = this.logs.map(log => ({
        ...log,
        timestamp: log.timestamp.toISOString()
      }));
      localStorage.setItem('aldem-cms-logs', JSON.stringify(serialized));
    } catch (e) {
      // Silenziosamente fallisci se storage pieno
    }
  }

  private loadLogsFromStorage() {
    try {
      const stored = localStorage.getItem('aldem-cms-logs');
      if (stored) {
        this.logs = JSON.parse(stored).map((log: any) => ({
          ...log,
          timestamp: new Date(log.timestamp)
        }));
      }
    } catch (e) {
      // Ignora errori di parsing
    }
  }

  getLogs(level?: LogEvent['level']): LogEvent[] {
    if (!level) return this.logs;
    return this.logs.filter(log => log.level === level);
  }

  clearLogs() {
    this.logs = [];
    localStorage.removeItem('aldem-cms-logs');
    this.info('📝 Logs cleared');
  }

  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  setConsoleOutput(enabled: boolean) {
    this.enableConsole = enabled;
  }

  setStorageOutput(enabled: boolean) {
    this.enableStorage = enabled;
  }
}

export const logger = new Logger();

// Global error handler
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    logger.error('Uncaught Error', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error?.toString()
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    logger.error('Unhandled Promise Rejection', {
      reason: event.reason?.toString()
    });
  });
}
