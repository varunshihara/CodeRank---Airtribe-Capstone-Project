import { submissionRepository } from '../repositories/submissionRepository';
import { executionRepository } from '../repositories/executionRepository';
import { redisService } from './redisQueue';
import { 
  SupportedLanguage, 
  ExecuteResponse, 
  ExecutionStatusResponse,
  ExecutionJob 
} from '../types';

export const executionService = {
  async createExecution(language: SupportedLanguage, code: string): Promise<ExecuteResponse> {
    // Create submission record
    const submission = await submissionRepository.create(language, code);
    console.log(`Submission created: ${submission.id}`);

    // Create execution record with QUEUED status
    const execution = await executionRepository.create(submission.id);
    console.log(`Execution created: ${execution.id} with status QUEUED`);

    // Push job to Redis queue
    const job: ExecutionJob = {
      execution_id: execution.id,
      submission_id: submission.id,
      language,
      code,
    };
    await redisService.pushJob(job);

    return { execution_id: execution.id };
  },

  async getExecutionStatus(executionId: string): Promise<ExecutionStatusResponse | null> {
    // First check Redis cache
    const cached = await redisService.getCachedExecutionResult(executionId);
    if (cached) {
      return {
        id: executionId,
        status: cached.status,
        output: cached.output,
        error: cached.error,
        execution_time_ms: cached.execution_time_ms,
      };
    }

    // If not in cache, fetch from PostgreSQL
    const execution = await executionRepository.findById(executionId);
    if (!execution) {
      return null;
    }

    // If execution is complete, cache it
    if (['COMPLETED', 'FAILED', 'TIMEOUT'].includes(execution.status)) {
      await redisService.cacheExecutionResult(executionId, {
        status: execution.status,
        output: execution.output,
        error: execution.error,
        execution_time_ms: execution.execution_time_ms,
      });
    }

    return {
      id: execution.id,
      status: execution.status,
      output: execution.output,
      error: execution.error,
      execution_time_ms: execution.execution_time_ms,
    };
  },
};
