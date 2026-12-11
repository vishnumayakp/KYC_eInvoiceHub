import { useCallback, useRef, useState } from 'react';
import { ExportError, mapExportError } from '../services/exportService';

export interface ExportSnackbarState {
  open: boolean;
  severity: 'success' | 'error';
  message: string;
  retryable: boolean;
}

export interface UseExportResult {
  run: (action: () => Promise<string | void>, successPrefix?: string) => Promise<void>;
  isLoading: boolean;
  error: ExportError | null;
  snackbar: ExportSnackbarState;
  liveMessage: string;
  closeSnackbar: () => void;
  retryLast: () => Promise<void>;
}

/**
 * Coordinates export downloads, prevents double-clicks, and exposes accessible
 * snackbar + aria-live status messages with optional Retry for transient errors.
 */
export function useExport(): UseExportResult {
  const inFlightRef = useRef(false);
  const lastActionRef = useRef<{ fn: () => Promise<string | void>; prefix: string } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ExportError | null>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [snackbar, setSnackbar] = useState<ExportSnackbarState>({
    open: false,
    severity: 'success',
    message: '',
    retryable: false,
  });

  const closeSnackbar = useCallback(() => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  }, []);

  const run = useCallback(async (action: () => Promise<string | void>, successPrefix = 'Excel downloaded') => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    lastActionRef.current = { fn: action, prefix: successPrefix };
    setIsLoading(true);
    setError(null);
    setLiveMessage('Preparing download...');

    try {
      const fileName = await action();
      const msg = fileName ? `${successPrefix}: ${fileName}` : successPrefix;
      setLiveMessage(msg);
      setSnackbar({
        open: true,
        severity: 'success',
        message: msg,
        retryable: false,
      });
    } catch (err: unknown) {
      const mapped = await mapExportError(err);
      setError(mapped);
      setLiveMessage(mapped.message);
      setSnackbar({
        open: true,
        severity: 'error',
        message: mapped.message,
        retryable: mapped.retryable,
      });
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  }, []);

  const retryLast = useCallback(async () => {
    const last = lastActionRef.current;
    if (!last) return;
    closeSnackbar();
    await run(last.fn, last.prefix);
  }, [closeSnackbar, run]);

  return {
    run,
    isLoading,
    error,
    snackbar,
    liveMessage,
    closeSnackbar,
    retryLast,
  };
}

export default useExport;
