import { Router, Request, Response } from 'express';
import { executionService } from '../services/executionService';
import { redisService } from '../services/redisQueue';
import { ExecuteRequest, SupportedLanguage } from '../types';

const router = Router();

const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['python', 'javascript', 'java', 'cpp'];

// Rate limiting middleware
const rateLimitMiddleware = async (req: Request, res: Response, next: Function) => {
  const identifier = req.ip || 'anonymous';
  const { allowed, remaining } = await redisService.checkRateLimit(identifier);

  res.setHeader('X-RateLimit-Remaining', remaining);

  if (!allowed) {
    return res.status(429).json({
      error: 'Rate limit exceeded. Please try again later.',
    });
  }

  next();
};

// POST /execute - Submit code for execution
router.post('/', rateLimitMiddleware, async (req: Request, res: Response) => {
  try {
    const { language, code } = req.body as ExecuteRequest;

    // Validation
    if (!language || !code) {
      return res.status(400).json({
        error: 'Missing required fields: language and code are required',
      });
    }

    if (!SUPPORTED_LANGUAGES.includes(language)) {
      return res.status(400).json({
        error: `Unsupported language. Supported languages: ${SUPPORTED_LANGUAGES.join(', ')}`,
      });
    }

    if (code.length > 50000) {
      return res.status(400).json({
        error: 'Code exceeds maximum length of 50000 characters',
      });
    }

    const result = await executionService.createExecution(language, code);
    
    return res.status(201).json(result);
  } catch (error) {
    console.error('Error creating execution:', error);
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
});

// GET /execute/:execution_id - Get execution status
router.get('/:execution_id', async (req: Request, res: Response) => {
  try {
    const { execution_id } = req.params;

    if (!execution_id) {
      return res.status(400).json({
        error: 'Execution ID is required',
      });
    }

    const result = await executionService.getExecutionStatus(execution_id);

    if (!result) {
      return res.status(404).json({
        error: 'Execution not found',
      });
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error fetching execution status:', error);
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
});

export default router;
