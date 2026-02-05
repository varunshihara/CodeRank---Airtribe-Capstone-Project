'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { api } from '@/lib/api';
import { 
  ExecutionStatusResponse, 
  SupportedLanguage, 
  UIState 
} from '@/types';

const POLLING_INTERVAL = 1500; // 1.5 seconds
const MAX_POLLING_ATTEMPTS = 60; // Max 90 seconds of polling

interface UseExecutionReturn {
  uiState: UIState;
  result: ExecutionStatusResponse | null;
  error: string | null;
  execute: (language: SupportedLanguage, code: string) => Promise<void>;
  reset: () => void;
}

export function useExecution(): UseExecutionReturn {
  const [uiState, setUiState] = useState<UIState>('idle');
  const [result, setResult] = useState<ExecutionStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const attemptCountRef = useRef(0);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearTimeout(pollingRef.current);
      }
    };
  }, []);

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearTimeout(pollingRef.current);
      pollingRef.current = null;
    }
    attemptCountRef.current = 0;
  }, []);

  const pollExecutionStatus = useCallback(async (executionId: string) => {
    attemptCountRef.current += 1;

    if (attemptCountRef.current > MAX_POLLING_ATTEMPTS) {
      stopPolling();
      setError('Polling timeout: execution is taking too long');
      setUiState('error');
      return;
    }

    try {
      const status = await api.getExecutionStatus(executionId);
      setResult(status);

      // Check if execution is still in progress
      if (status.status === 'QUEUED' || status.status === 'RUNNING') {
        setUiState('running');
        // Continue polling
        pollingRef.current = setTimeout(() => {
          pollExecutionStatus(executionId);
        }, POLLING_INTERVAL);
      } else if (status.status === 'COMPLETED') {
        stopPolling();
        setUiState('completed');
      } else {
        // FAILED or TIMEOUT
        stopPolling();
        setError(status.error || 'Execution failed');
        setUiState('error');
      }
    } catch (err) {
      stopPolling();
      setError(err instanceof Error ? err.message : 'Failed to fetch execution status');
      setUiState('error');
    }
  }, [stopPolling]);

  const execute = useCallback(async (language: SupportedLanguage, code: string) => {
    // Reset state
    stopPolling();
    setResult(null);
    setError(null);
    setUiState('submitting');

    try {
      // Submit code for execution
      const { execution_id } = await api.execute({ language, code });
      
      // Start polling for status
      setUiState('running');
      pollExecutionStatus(execution_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit code');
      setUiState('error');
    }
  }, [stopPolling, pollExecutionStatus]);

  const reset = useCallback(() => {
    stopPolling();
    setUiState('idle');
    setResult(null);
    setError(null);
  }, [stopPolling]);

  return {
    uiState,
    result,
    error,
    execute,
    reset,
  };
}
