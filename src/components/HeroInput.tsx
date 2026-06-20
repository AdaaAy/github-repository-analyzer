"use client";

import { useState, useRef, KeyboardEvent } from "react";

interface HeroInputProps {
  onAnalyze: (repoUrl: string, language: "tr" | "en") => void;
  isLoading: boolean;
}

export default function HeroInput({ onAnalyze, isLoading }: HeroInputProps) {
  const [repoUrl, setRepoUrl] = useState("");
  const [language, setLanguage] = useState<"tr" | "en">("tr");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    const trimmed = repoUrl.trim();
    if (!trimmed || isLoading) return;
    onAnalyze(trimmed, language);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div className="hero-input-wrapper">
      <div className="hero-input-container">
        <div className="input-row">
          <div className="input-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
            </svg>
          </div>
          <input
            ref={inputRef}
            id="repo-url-input"
            type="url"
            className="hero-input"
            placeholder="https://github.com/owner/repo"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            autoComplete="off"
            spellCheck={false}
          />
          <div className="lang-toggle">
            <button
              id="lang-tr"
              type="button"
              className={`lang-btn ${language === "tr" ? "active" : ""}`}
              onClick={() => setLanguage("tr")}
              disabled={isLoading}
              title="Türkçe rapor"
            >
              TR
            </button>
            <button
              id="lang-en"
              type="button"
              className={`lang-btn ${language === "en" ? "active" : ""}`}
              onClick={() => setLanguage("en")}
              disabled={isLoading}
              title="English report"
            >
              EN
            </button>
          </div>
          <button
            id="analyze-btn"
            type="button"
            className="analyze-btn"
            onClick={handleSubmit}
            disabled={isLoading || !repoUrl.trim()}
          >
            {isLoading ? (
              <span className="btn-loading">
                <span className="spinner" />
                Analiz ediliyor...
              </span>
            ) : (
              <span className="btn-text">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
                Analiz Et
              </span>
            )}
          </button>
        </div>
        <p className="input-hint">
          Format: <code>https://github.com/owner/repo</code>
        </p>
      </div>
    </div>
  );
}
