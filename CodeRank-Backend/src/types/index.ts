export type ExecutionStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'TIMEOUT';

export type SupportedLanguage = 'python' | 'javascript' | 'java' | 'cpp';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

export interface Submission {
  id: string;
  user_id: string | null;
  language: SupportedLanguage;
  code: string;
  created_at: Date;
}

export interface Execution {
  id: string;
  submission_id: string;
  status: ExecutionStatus;
  output: string | null;
  error: string | null;
  execution_time_ms: number | null;
  created_at: Date;
}

export interface ExecutionJob {
  execution_id: string;
  submission_id: string;
  language: SupportedLanguage;
  code: string;
}

export interface ExecutionResult {
  status: ExecutionStatus;
  output: string | null;
  error: string | null;
  execution_time_ms: number | null;
}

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
