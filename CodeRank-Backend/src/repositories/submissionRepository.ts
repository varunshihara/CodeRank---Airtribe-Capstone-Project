import { query } from '../db/pool';
import { Submission, SupportedLanguage } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const submissionRepository = {
  async create(language: SupportedLanguage, code: string, userId?: string): Promise<Submission> {
    const id = uuidv4();
    const result = await query<Submission>(
      `INSERT INTO submissions (id, user_id, language, code)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, userId || null, language, code]
    );
    return result[0];
  },

  async findById(id: string): Promise<Submission | null> {
    const result = await query<Submission>(
      'SELECT * FROM submissions WHERE id = $1',
      [id]
    );
    return result[0] || null;
  },

  async findByUserId(userId: string, limit = 10, offset = 0): Promise<Submission[]> {
    return query<Submission>(
      `SELECT * FROM submissions 
       WHERE user_id = $1 
       ORDER BY created_at DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
  },
};
