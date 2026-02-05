import { query } from '../db/pool';
import { Execution, ExecutionStatus, ExecutionResult } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const executionRepository = {
  async create(submissionId: string): Promise<Execution> {
    const id = uuidv4();
    const result = await query<Execution>(
      `INSERT INTO executions (id, submission_id, status)
       VALUES ($1, $2, 'QUEUED')
       RETURNING *`,
      [id, submissionId]
    );
    return result[0];
  },

  async findById(id: string): Promise<Execution | null> {
    const result = await query<Execution>(
      'SELECT * FROM executions WHERE id = $1',
      [id]
    );
    return result[0] || null;
  },

  async updateStatus(id: string, status: ExecutionStatus): Promise<Execution | null> {
    const result = await query<Execution>(
      `UPDATE executions 
       SET status = $2 
       WHERE id = $1 
       RETURNING *`,
      [id, status]
    );
    return result[0] || null;
  },

  async updateResult(id: string, result: ExecutionResult): Promise<Execution | null> {
    const queryResult = await query<Execution>(
      `UPDATE executions 
       SET status = $2, output = $3, error = $4, execution_time_ms = $5 
       WHERE id = $1 
       RETURNING *`,
      [id, result.status, result.output, result.error, result.execution_time_ms]
    );
    return queryResult[0] || null;
  },

  async findBySubmissionId(submissionId: string): Promise<Execution[]> {
    return query<Execution>(
      'SELECT * FROM executions WHERE submission_id = $1 ORDER BY created_at DESC',
      [submissionId]
    );
  },
};
