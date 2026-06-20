"use client";

import { useState } from "react";
import HeroInput from "@/components/HeroInput";
import LoadingState from "@/components/LoadingState";
import ErrorMessage from "@/components/ErrorMessage";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import FileTree from "@/components/FileTree";
import ReportActions from "@/components/ReportActions";
import { AppState, AnalyzeResponse } from "@/types";
import { formatStars } from "@/lib/utils";

const initialState: AppState = {
  status: "idle",
  repoUrl: "",
  language: "tr",
  report: null,
  repo: null,
  selectedFiles: [],
  fileTree: null,
  error: null,
};

export default function HomePage() {
  const [state, setState] = useState<AppState>(initialState);

  const handleAnalyze = async (repoUrl: string, language: "tr" | "en") => {
    setState({
      ...initialState,
      status: "loading",
      repoUrl,
      language,
    });

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl, language }),
      });

      const data: AnalyzeResponse = await response.json();

      if (!data.success) {
        setState((prev) => ({
          ...prev,
          status: "error",
          error: data.error,
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        status: "success",
        report: data.report,
        repo: data.repo,
        selectedFiles: data.selectedFiles,
        fileTree: data.fileTree,
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        status: "error",
        error: "Sunucuya bağlanırken bir hata oluştu. İnternet bağlantınızı kontrol edin.",
      }));
    }
  };

  // Rate limit hatasını özel mesajla yakala
  function isRateLimitMessage(msg: string | null | undefined): boolean {
    if (!msg) return false;
    return (
      msg.includes("rate limit") ||
      msg.includes("Rate limit") ||
      msg.includes("Birkaç dakika")
    );
  }

  const handleRetry = () => {
    setState(initialState);
  };

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="app-header">
        <div className="header-inner">
          <a href="/" className="header-logo">
            <svg className="logo-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
            </svg>
            <span className="header-title">RepoAnalyzer</span>
          </a>
          <div className="header-sep" />
          <span className="header-badge">Powered by OpenRouter</span>
        </div>
      </header>

      {/* Main */}
      <main className="app-main" id="main-content">
        <div className="main-inner">
          {/* Hero */}
          <section className="hero-section">
            <span className="hero-eyebrow">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
              AI Repository Analyzer
            </span>

            <h1 className="hero-headline">
              GitHub Repolarını{" "}
              <span className="accent">Saniyeler İçinde</span>{" "}
              Anlayın
            </h1>

            <p className="hero-sub">
              Herhangi bir GitHub repository URL&apos;sini yapıştırın.
              Mimari, güvenlik açıkları, kod kalitesi ve geliştirme önerileri
              içeren kapsamlı bir analiz raporu alın.
            </p>

            <HeroInput
              onAnalyze={handleAnalyze}
              isLoading={state.status === "loading"}
            />
          </section>

          {/* Loading */}
          {state.status === "loading" && <LoadingState />}

          {/* Error */}
          {state.status === "error" && state.error && (
            <>
              {isRateLimitMessage(state.error) && (
                <div className="rate-limit-banner" role="alert" aria-live="assertive">
                  <span className="rate-limit-icon">⏳</span>
                  <div>
                    <strong>API Rate Limit Aşıldı</strong>
                    <p>Birkaç dakika sonra tekrar deneyin veya daha küçük bir repo seçin.</p>
                  </div>
                </div>
              )}
              <ErrorMessage error={state.error} onRetry={handleRetry} />
            </>
          )}

          {/* Results */}
          {state.status === "success" && state.repo && state.report && (
            <section className="results-section" aria-label="Analiz Sonuçları">
              {/* Repo meta bar */}
              <div className="repo-meta-bar">
                <div className="repo-name">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                  </svg>
                  <a
                    href={state.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="repo-link"
                  >
                    {state.repo.owner}/{state.repo.name}
                  </a>
                </div>

                {state.repo.description && (
                  <p className="repo-description">{state.repo.description}</p>
                )}

                <div className="repo-stats">
                  {state.repo.language && (
                    <span className="repo-stat">
                      <span className="lang-dot" />
                      {state.repo.language}
                    </span>
                  )}
                  {state.repo.stars !== undefined && (
                    <span className="repo-stat">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      {formatStars(state.repo.stars)}
                    </span>
                  )}
                </div>
              </div>

              {/* Grid */}
              <div className="results-grid">
                {/* Sidebar */}
                <FileTree selectedFiles={state.selectedFiles} />

                {/* Report */}
                <div className="report-panel">
                  <div className="report-panel-header">
                    <span className="report-panel-title">📊 Analiz Raporu</span>
                    <ReportActions
                      report={state.report}
                      repoName={state.repo.name}
                    />
                  </div>
                  <div className="report-content">
                    <MarkdownRenderer content={state.report} />
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-inner">
          RepoAnalyzer — GitHub API + OpenRouter ile çalışır.
          Tüm repolar desteklenir. Ancak analiz süresi reponun boyutuna göre değişebilir.
        </div>
      </footer>
    </div>
  );
}
