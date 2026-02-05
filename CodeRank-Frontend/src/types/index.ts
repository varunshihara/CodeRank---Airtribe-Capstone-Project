export type ExecutionStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'TIMEOUT';

export type SupportedLanguage = 'python' | 'javascript' | 'java' | 'cpp';

export interface ExecuteRequest {
  language: SupportedLanguage;
  code: string;
}

export interface ExecuteResponse {
  execution_id: string;
}

export interface ExecutionStatusResponse {
  id: string;
  status: ExecutionStatus;
  output: string | null;
  error: string | null;
  execution_time_ms: number | null;
}

export type UIState = 'idle' | 'submitting' | 'running' | 'completed' | 'error';

export interface LanguageOption {
  value: SupportedLanguage;
  label: string;
  defaultCode: string;
}
