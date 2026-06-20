// ─── Request / Response ───────────────────────────────────────────────────────

export interface AnalyzeRequest {
  repoUrl: string;
  language: "tr" | "en";
}

export interface RepoInfo {
  owner: string;
  name: string;
  description?: string;
  stars?: number;
  language?: string;
}

export interface AnalyzeSuccessResponse {
  success: true;
  report: string;
  repo: RepoInfo;
  selectedFiles: string[];
  fileTree: string;
}

export interface AnalyzeErrorResponse {
  success: false;
  error: string;
}

export type AnalyzeResponse = AnalyzeSuccessResponse | AnalyzeErrorResponse;

// ─── GitHub ───────────────────────────────────────────────────────────────────

export interface GitHubTreeItem {
  path: string;
  type: "blob" | "tree";
  size?: number;
  sha: string;
}

export interface GitHubParsedUrl {
  owner: string;
  repo: string;
}

export interface FileContent {
  path: string;
  content: string;
  truncated: boolean;
}

// ─── File Selector ────────────────────────────────────────────────────────────

export interface ScoredFile {
  path: string;
  score: number;
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export type AppStatus = "idle" | "loading" | "success" | "error";

export interface AppState {
  status: AppStatus;
  repoUrl: string;
  language: "tr" | "en";
  report: string | null;
  repo: RepoInfo | null;
  selectedFiles: string[];
  fileTree: string | null;
  error: string | null;
}
