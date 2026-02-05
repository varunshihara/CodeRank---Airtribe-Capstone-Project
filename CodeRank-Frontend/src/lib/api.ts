import { 
  ExecuteRequest, 
  ExecuteResponse, 
  ExecutionStatusResponse 
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      errorData.error || `HTTP error ${response.status}`
    );
  }
  return response.json();
}

export const api = {
  /**
   * Submit code for execution
   */
  async execute(request: ExecuteRequest): Promise<ExecuteResponse> {
    const response = await fetch(`${API_BASE_URL}/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
    return handleResponse<ExecuteResponse>(response);
  },

  /**
   * Get execution status by ID
   */
  async getExecutionStatus(executionId: string): Promise<ExecutionStatusResponse> {
    const response = await fetch(`${API_BASE_URL}/execute/${executionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return handleResponse<ExecutionStatusResponse>(response);
  },
};

export { ApiError };
