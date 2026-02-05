import { spawn } from 'child_process';
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { config } from '../config';
import { redisService } from '../services/redisQueue';
import { executionRepository } from '../repositories/executionRepository';
import { ExecutionJob, ExecutionResult, SupportedLanguage } from '../types';

const TEMP_DIR = '/tmp/coderank-executions';

// Language configurations for Docker execution
const LANGUAGE_CONFIG: Record<SupportedLanguage, {
  image: string;
  fileExtension: string;
  compileCommand?: string[];
  runCommand: string[];
}> = {
  python: {
    image: 'python:3.11-slim',
    fileExtension: 'py',
    runCommand: ['python', '/code/main.py'],
  },
  javascript: {
    image: 'node:20-slim',
    fileExtension: 'js',
    runCommand: ['node', '/code/main.js'],
  },
  java: {
    image: 'eclipse-temurin:17',
    fileExtension: 'java',
    compileCommand: ['javac', '/code/Main.java'],
    runCommand: ['java', '-cp', '/code', 'Main'],
  },
  cpp: {
    image: 'gcc:13',
    fileExtension: 'cpp',
    compileCommand: ['g++', '-o', '/code/main', '/code/main.cpp'],
    runCommand: ['/code/main'],
  },
};

async function executeInDocker(job: ExecutionJob): Promise<ExecutionResult> {
  const { execution_id, language, code } = job;
  const langConfig = LANGUAGE_CONFIG[language];
  const executionDir = join(TEMP_DIR, execution_id);

  try {
    // Create temp directory for this execution
    if (!existsSync(TEMP_DIR)) {
      mkdirSync(TEMP_DIR, { recursive: true });
    }
    mkdirSync(executionDir, { recursive: true });

    // Write code to file
    const fileName = language === 'java' ? 'Main.java' : `main.${langConfig.fileExtension}`;
    const filePath = join(executionDir, fileName);
    writeFileSync(filePath, code);

    const startTime = Date.now();

    // Build Docker command with security constraints
    const dockerArgs = [
      'run',
      '--rm',
      '--network', 'none',           // No network access
      '--memory', `${config.execution.memoryLimitMb}m`,
      '--cpus', `${config.execution.cpuLimit}`,
      '--pids-limit', '50',          // Limit number of processes
      '--read-only',                  // Read-only root filesystem
      '--tmpfs', '/tmp:rw,noexec,nosuid,size=64m',  // Writable tmp
      '-v', `${executionDir}:/code:ro`,  // Mount code as read-only
      '-w', '/code',
      '--user', '1000:1000',         // Run as non-root
      langConfig.image,
    ];

    // Handle compilation if needed
    if (langConfig.compileCommand) {
      // For compiled languages, we need a writable directory
      dockerArgs.splice(dockerArgs.indexOf('--read-only'), 1);
      dockerArgs.splice(dockerArgs.indexOf(`${executionDir}:/code:ro`), 1, `${executionDir}:/code:rw`);
      
      const compileResult = await runDockerCommand([
        ...dockerArgs.slice(0, -1),
        langConfig.image,
        ...langConfig.compileCommand,
      ], config.execution.timeoutMs);

      if (compileResult.error) {
        return {
          status: 'FAILED',
          output: null,
          error: `Compilation error:\n${compileResult.stderr || compileResult.error}`,
          execution_time_ms: Date.now() - startTime,
        };
      }
    }

    // Run the code
    const runArgs = [
      ...dockerArgs.slice(0, -1),
      langConfig.image,
      ...langConfig.runCommand,
    ];

    const result = await runDockerCommand(runArgs, config.execution.timeoutMs);
    const executionTime = Date.now() - startTime;

    if (result.timeout) {
      return {
        status: 'TIMEOUT',
        output: result.stdout || null,
        error: 'Execution timed out',
        execution_time_ms: executionTime,
      };
    }

    if (result.error || result.exitCode !== 0) {
      return {
        status: 'FAILED',
        output: result.stdout || null,
        error: result.stderr || result.error || 'Execution failed',
        execution_time_ms: executionTime,
      };
    }

    return {
      status: 'COMPLETED',
      output: result.stdout || '',
      error: null,
      execution_time_ms: executionTime,
    };
  } finally {
    // Cleanup temp directory
    try {
      if (existsSync(executionDir)) {
        rmSync(executionDir, { recursive: true, force: true });
      }
    } catch (cleanupError) {
      console.error(`Failed to cleanup execution directory: ${executionDir}`, cleanupError);
    }
  }
}

interface DockerCommandResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  error?: string;
  timeout?: boolean;
}

function runDockerCommand(args: string[], timeoutMs: number): Promise<DockerCommandResult> {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let killed = false;

    const proc = spawn('docker', args);

    const timeout = setTimeout(() => {
      killed = true;
      proc.kill('SIGKILL');
    }, timeoutMs);

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
      // Limit output size
      if (stdout.length > 100000) {
        killed = true;
        proc.kill('SIGKILL');
      }
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
      if (stderr.length > 100000) {
        killed = true;
        proc.kill('SIGKILL');
      }
    });

    proc.on('close', (code) => {
      clearTimeout(timeout);
      resolve({
        stdout: stdout.substring(0, 100000),
        stderr: stderr.substring(0, 100000),
        exitCode: code,
        timeout: killed && code === null,
      });
    });

    proc.on('error', (err) => {
      clearTimeout(timeout);
      resolve({
        stdout,
        stderr,
        exitCode: null,
        error: err.message,
      });
    });
  });
}

async function processJob(job: ExecutionJob): Promise<void> {
  console.log(`Processing job: ${job.execution_id}`);

  try {
    // Update status to RUNNING
    await executionRepository.updateStatus(job.execution_id, 'RUNNING');
    await redisService.invalidateCache(job.execution_id);

    // Execute code
    const result = await executeInDocker(job);

    // Update result in PostgreSQL
    await executionRepository.updateResult(job.execution_id, result);

    // Cache the result in Redis
    await redisService.cacheExecutionResult(job.execution_id, result);

    console.log(`Job completed: ${job.execution_id} with status ${result.status}`);
  } catch (error) {
    console.error(`Job failed: ${job.execution_id}`, error);

    const errorResult: ExecutionResult = {
      status: 'FAILED',
      output: null,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      execution_time_ms: null,
    };

    await executionRepository.updateResult(job.execution_id, errorResult);
    await redisService.cacheExecutionResult(job.execution_id, errorResult);
  }
}

async function startWorker(): Promise<void> {
  console.log('Worker started, waiting for jobs...');

  while (true) {
    try {
      const job = await redisService.popJob();
      if (job) {
        await processJob(job);
      }
    } catch (error) {
      console.error('Error processing job:', error);
      // Wait a bit before retrying to avoid tight loop on persistent errors
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}

// Start worker if this file is executed directly
if (require.main === module) {
  startWorker().catch((err) => {
    console.error('Worker failed to start:', err);
    process.exit(1);
  });
}

export { startWorker, executeInDocker, processJob };
