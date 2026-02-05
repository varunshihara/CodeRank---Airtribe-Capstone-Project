# CodeRank Frontend

Online code execution platform frontend built with Next.js and TypeScript.

## Features

- Code editor with syntax highlighting support
- Language selection (Python, JavaScript, Java, C++)
- Real-time execution status polling
- Clean, developer-focused UI

## Setup

### Prerequisites

- Node.js 18+

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.local.example .env.local
# Edit .env.local with your backend API URL
```

### Running

Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/              # Next.js App Router pages
├── components/       # React components
├── hooks/            # Custom React hooks
├── lib/              # Utilities and API client
└── types/            # TypeScript type definitions
```

## Components

- **CodeEditor**: Text area for writing code with language selection
- **OutputPanel**: Displays execution status and results

## Hooks

- **useExecution**: Manages code submission and status polling

## UI States

1. **Idle**: Ready to submit code
2. **Submitting**: Code being submitted to backend
3. **Running**: Code being executed (polling for status)
4. **Completed**: Execution finished successfully
5. **Error**: Execution failed or timed out
