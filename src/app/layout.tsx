import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoAnalyzer | GitHub Repository Analyzer — AI-Powered Code Analysis",
  description:
    "Analyze any GitHub repository instantly. Get a comprehensive technical report including architecture overview, security issues, improvement suggestions, and more — powered by OpenRouter.",
  keywords: [
    "github repository analyzer",
    "code analysis",
    "ai code review",
    "github api",
    "openrouter",
    "technical analysis",
  ],
  authors: [{ name: "GitHub Repository Analyzer" }],
  openGraph: {
    title: "GitHub Repository Analyzer",
    description: "AI-powered technical analysis for any GitHub repository.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
