"use client";

import { UIState, ExecutionStatusResponse } from "@/types";

interface OutputPanelProps {
  uiState: UIState;
  result: ExecutionStatusResponse | null;
  error: string | null;
}

export function OutputPanel({ uiState, result, error }: OutputPanelProps) {
  const renderContent = () => {
    switch (uiState) {
      case "idle":
        return (
          <div className="output-placeholder">
            Click "Run" to execute your code
          </div>
        );

      case "submitting":
        return (
          <div className="output-loading">
            <div className="spinner" />
            <span>Submitting code...</span>
          </div>
        );

      case "running":
        return (
          <div className="output-loading">
            <div className="spinner" />
            <span>
              Running...
              {result?.status === "QUEUED" && " (Queued)"}
              {result?.status === "RUNNING" && " (Executing)"}
            </span>
          </div>
        );

      case "completed":
        return (
          <div className="output-result">
            <div className="output-header success">
              ✓ Completed
              {result?.execution_time_ms && (
                <span className="execution-time">
                  {result.execution_time_ms}ms
                </span>
              )}
            </div>
            <div className="output-section">
              <div className="output-label">Output:</div>
              <pre className="output-content">
                {result?.output || "(No output)"}
              </pre>
            </div>
          </div>
        );

      case "error":
        return (
          <div className="output-result">
            <div className="output-header error">
              ✗ {result?.status === "TIMEOUT" ? "Timeout" : "Failed"}
              {result?.execution_time_ms && (
                <span className="execution-time">
                  {result.execution_time_ms}ms
                </span>
              )}
            </div>
            {result?.output && (
              <div className="output-section">
                <div className="output-label">Output:</div>
                <pre className="output-content">{result.output}</pre>
              </div>
            )}
            <div className="output-section">
              <div className="output-label">Error:</div>
              <pre className="output-content error-text">
                {result?.error || error || "Unknown error"}
              </pre>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return <div className="output-panel">{renderContent()}</div>;
}
