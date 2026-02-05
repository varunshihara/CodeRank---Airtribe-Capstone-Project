"use client";

import { useState } from "react";
import { SupportedLanguage } from "@/types";
import { LANGUAGES } from "@/lib/languages";

interface CodeEditorProps {
  code: string;
  language: SupportedLanguage;
  onCodeChange: (code: string) => void;
  onLanguageChange: (language: SupportedLanguage) => void;
  disabled?: boolean;
}

export function CodeEditor({
  code,
  language,
  onCodeChange,
  onLanguageChange,
  disabled = false,
}: CodeEditorProps) {
  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLanguage = e.target.value as SupportedLanguage;
    onLanguageChange(newLanguage);
    // Set default code for the new language
    const langConfig = LANGUAGES.find((l) => l.value === newLanguage);
    if (langConfig) {
      onCodeChange(langConfig.defaultCode);
    }
  };

  return (
    <div className="editor-container">
      <div className="editor-header">
        <select
          value={language}
          onChange={handleLanguageChange}
          disabled={disabled}
          className="language-select"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>
      <textarea
        value={code}
        onChange={(e) => onCodeChange(e.target.value)}
        disabled={disabled}
        className="code-textarea"
        placeholder="Write your code here..."
        spellCheck={false}
      />
    </div>
  );
}
