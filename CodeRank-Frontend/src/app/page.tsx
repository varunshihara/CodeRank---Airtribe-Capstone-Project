"use client";

import { useState } from "react";
import { CodeEditor } from "@/components/CodeEditor";
import { OutputPanel } from "@/components/OutputPanel";
import { useExecution } from "@/hooks/useExecution";
import { SupportedLanguage } from "@/types";
import { LANGUAGES } from "@/lib/languages";

export default function Home() {
  const [language, setLanguage] = useState<SupportedLanguage>("python");
  const [code, setCode] = useState(LANGUAGES[0].defaultCode);

  const { uiState, result, error, execute, reset } = useExecution();

  const isRunning = uiState === "submitting" || uiState === "running";

  const handleRun = () => {
    if (code.trim()) {
      execute(language, code);
    }
  };

  const getStatusText = () => {
    switch (uiState) {
      case "idle":
        return "Ready";
      case "submitting":
        return "Submitting...";
      case "running":
        return "Running...";
      case "completed":
        return "Completed";
      case "error":
        return "Failed";
      default:
        return "";
    }
  };

  const getStatusClass = () => {
    switch (uiState) {
      case "completed":
        return "success";
      case "error":
        return "error";
      case "submitting":
      case "running":
        return "running";
      default:
        return "idle";
    }
  };

  return (
    <div className="container">
      <header className="header">
        <div className="logo">
          Code<span>Rank</span>
        </div>
        <div className="status-indicator">
          <div className={`status-dot ${getStatusClass()}`} />
          <span>{getStatusText()}</span>
        </div>
      </header>

      <div className="controls">
        <button
          className="btn btn-primary"
          onClick={handleRun}
          disabled={isRunning || !code.trim()}
        >
          {isRunning ? "Running..." : "▶ Run"}
        </button>
        {(uiState === "completed" || uiState === "error") && (
          <button className="btn btn-secondary" onClick={reset}>
            Clear
          </button>
        )}
      </div>

      <main className="main-content">
        <CodeEditor
          code={code}
          language={language}
          onCodeChange={setCode}
          onLanguageChange={setLanguage}
          disabled={isRunning}
        />
        <OutputPanel uiState={uiState} result={result} error={error} />
      </main>
    </div>
  );
}
