# CodeRank Backend

Online code execution platform backend built with Node.js, Express, PostgreSQL, and Redis.

## Architecture

- **Express API**: Handles code submission and status polling
- **PostgreSQL**: Stores submissions and execution results
- **Redis**: Job queue for async execution, result caching, and rate limiting
- **Worker**: Processes jobs and executes code in Docker containers

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- Docker

### Installation

1. Install dependencies:
```bash
npm install
```

2. Copy environment file and configure:
```bash
cp .env.example .env
# Edit .env with your database and Redis credentials
```

3. Run database migrations:
```bash
npm run migrate
```

4. Pull Docker images for code execution:
```bash
docker pull python:3.11-slim
docker pull node:20-slim
docker pull openjdk:17-slim
docker pull gcc:13
```

### Running

Start the API server:
```bash
npm run dev
```

Start the worker (in a separate terminal):
```bash
npm run worker
```

## API Endpoints

### POST /execute
Submit code for execution.

**Request:**
```json
{
  "language": "python",
  "code": "print('Hello, World!')"
}
```

**Response:**
```json
{
  "execution_id": "uuid"
}
```

### GET /execute/:execution_id
Get execution status.

**Response:**
```json
{
  "id": "uuid",
  "status": "COMPLETED",
  "output": "Hello, World!\\n",
  "error": null,
  "execution_time_ms": 150
}
```

## Supported Languages

- Python 3.11
- JavaScript (Node.js 20)
- Java 17
- C++ (GCC 13)

## Security

- Code runs in isolated Docker containers
- No network access
- Memory and CPU limits enforced
- Timeouts enforced
- Containers run as non-root
- Rate limiting at API layer
