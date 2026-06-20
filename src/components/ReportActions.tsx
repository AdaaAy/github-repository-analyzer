"use client";

import { useState } from "react";
import { downloadMarkdown } from "@/lib/utils";

interface ReportActionsProps {
  report: string;
  repoName: string;
}

export default function ReportActions({ report, repoName }: ReportActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for browsers without clipboard API
      const textarea = document.createElement("textarea");
      textarea.value = report;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const filename = `${repoName.replace(/[^a-z0-9-]/gi, "-")}-analysis.md`;
    downloadMarkdown(report, filename);
  };

  return (
    <div className="report-actions">
      <button
        id="copy-report-btn"
        type="button"
        className={`action-btn ${copied ? "action-btn--success" : ""}`}
        onClick={handleCopy}
        title="Raporu panoya kopyala"
      >
        {copied ? (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Kopyalandı!
          </>
        ) : (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            Raporu Kopyala
          </>
        )}
      </button>

      <button
        id="download-report-btn"
        type="button"
        className="action-btn"
        onClick={handleDownload}
        title="Raporu Markdown dosyası olarak indir"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Markdown İndir
      </button>
    </div>
  );
}
