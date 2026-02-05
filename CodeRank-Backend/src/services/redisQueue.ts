import Redis from 'ioredis';
import { config } from '../config';
import { ExecutionJob, ExecutionResult } from '../types';

const QUEUE_NAME = 'execution_queue';
const CACHE_PREFIX = 'execution:';
const CACHE_TTL = 3600; // 1 hour

class RedisService {
  private client: Redis;
  private subscriber: Redis;

  constructor() {
    const redisConfig = {
      host: config.redis.host,
      port: config.redis.port,
      maxRetriesPerRequest: null,
    };

    this.client = new Redis(redisConfig);
    this.subscriber = new Redis(redisConfig);

    this.client.on('error', (err) => {
      console.error('Redis client error:', err);
    });

    this.client.on('connect', () => {
      console.log('Redis client connected');
    });
  }

  // Queue operations
  async pushJob(job: ExecutionJob): Promise<void> {
    await this.client.lpush(QUEUE_NAME, JSON.stringify(job));
    console.log(`Job pushed to queue: ${job.execution_id}`);
  }

  async popJob(): Promise<ExecutionJob | null> {
    const result = await this.client.brpop(QUEUE_NAME, 0);
    if (result) {
      const [, jobData] = result;
      return JSON.parse(jobData) as ExecutionJob;
    }
    return null;
  }

  async getQueueLength(): Promise<number> {
    return this.client.llen(QUEUE_NAME);
  }

  // Cache operations
  async cacheExecutionResult(executionId: string, result: ExecutionResult): Promise<void> {
    const key = `${CACHE_PREFIX}${executionId}`;
    await this.client.setex(key, CACHE_TTL, JSON.stringify(result));
    console.log(`Cached execution result: ${executionId}`);
  }

  async getCachedExecutionResult(executionId: string): Promise<ExecutionResult | null> {
    const key = `${CACHE_PREFIX}${executionId}`;
    const cached = await this.client.get(key);
    if (cached) {
      console.log(`Cache hit for execution: ${executionId}`);
      return JSON.parse(cached) as ExecutionResult;
    }
    console.log(`Cache miss for execution: ${executionId}`);
    return null;
  }

  async invalidateCache(executionId: string): Promise<void> {
    const key = `${CACHE_PREFIX}${executionId}`;
    await this.client.del(key);
  }

  // Rate limiting
  async checkRateLimit(identifier: string): Promise<{ allowed: boolean; remaining: number }> {
    const key = `ratelimit:${identifier}`;
    const current = await this.client.incr(key);
    
    if (current === 1) {
      await this.client.pexpire(key, config.rateLimit.windowMs);
    }

    const allowed = current <= config.rateLimit.maxRequests;
    const remaining = Math.max(0, config.rateLimit.maxRequests - current);

    return { allowed, remaining };
  }

  // Cleanup
  async close(): Promise<void> {
    await this.client.quit();
    await this.subscriber.quit();
    console.log('Redis connections closed');
  }
}

export const redisService = new RedisService();
