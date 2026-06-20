import { GitHubTreeItem, RepoInfo, FileContent } from "@/types";

// ─── Mock Repo Info ───────────────────────────────────────────────────────────

export const mockRepoInfo: RepoInfo = {
  owner: "octocat",
  name: "hello-world",
  description: "My first repository on GitHub!",
  stars: 1234,
  language: "JavaScript",
};

// ─── Mock Tree Items ──────────────────────────────────────────────────────────

export const mockTreeItems: GitHubTreeItem[] = [
  { path: "README.md", type: "blob", sha: "abc1", size: 500 },
  { path: "package.json", type: "blob", sha: "abc2", size: 800 },
  { path: "tsconfig.json", type: "blob", sha: "abc3", size: 400 },
  { path: "src", type: "tree", sha: "abc4" },
  { path: "src/index.ts", type: "blob", sha: "abc5", size: 1200 },
  { path: "src/lib", type: "tree", sha: "abc6" },
  { path: "src/lib/utils.ts", type: "blob", sha: "abc7", size: 600 },
  // Excluded files — should be filtered out
  { path: "node_modules/lodash/index.js", type: "blob", sha: "abc8", size: 9999 },
  { path: ".git/config", type: "blob", sha: "abc9", size: 200 },
  { path: "dist/bundle.js", type: "blob", sha: "abc10", size: 50000 },
  { path: ".next/server/app.js", type: "blob", sha: "abc11", size: 30000 },
  { path: "coverage/lcov.info", type: "blob", sha: "abc12", size: 2000 },
  { path: "package-lock.json", type: "blob", sha: "abc13", size: 200000 },
  { path: "yarn.lock", type: "blob", sha: "abc14", size: 180000 },
  { path: "public/logo.png", type: "blob", sha: "abc15", size: 3000 },
  { path: "assets/video.mp4", type: "blob", sha: "abc16", size: 5000000 },
  { path: "build/index.js", type: "blob", sha: "abc17", size: 10000 },
];

// ─── Mock File Content ────────────────────────────────────────────────────────

export const mockFileContents: FileContent[] = [
  {
    path: "README.md",
    content: "# Hello World\nThis is a test repository.",
    truncated: false,
  },
  {
    path: "package.json",
    content: JSON.stringify({ name: "hello-world", version: "1.0.0" }, null, 2),
    truncated: false,
  },
  {
    path: "src/index.ts",
    content: "export const greet = (name: string) => `Hello, ${name}!`;",
    truncated: false,
  },
];

// ─── Mock Analysis Response ───────────────────────────────────────────────────

// Contains all required sections: summary, architecture, readme, potentialBugs, suggestions
export const mockAnalysisText = `
## 1. summary
Bu repository JavaScript ile yazılmış basit bir "Hello World" projesidir.

## 2. architecture
Proje tek bir giriş dosyasına sahip düz bir yapıdır.
- src/index.ts ana giriş noktasıdır.

## 3. readme
# Hello World
Projeyi klonlayıp çalıştırabilirsiniz.

## 4. potentialBugs
- Hata yönetimi eksik.
- Tip tanımlamaları yetersiz.

## 5. suggestions
- TypeScript strict modunu etkinleştirin.
- Unit testler ekleyin.
`.trim();

// ─── GitHub API Response Helpers ──────────────────────────────────────────────

export const mockGitHubRepoResponse = {
  name: mockRepoInfo.name,
  full_name: `${mockRepoInfo.owner}/${mockRepoInfo.name}`,
  description: mockRepoInfo.description,
  stargazers_count: mockRepoInfo.stars,
  language: mockRepoInfo.language,
  default_branch: "main",
  private: false,
};

export const mockGitHubTreeResponse = {
  sha: "main",
  url: "https://api.github.com/repos/octocat/hello-world/git/trees/main",
  tree: mockTreeItems.map((item) => ({
    path: item.path,
    type: item.type,
    sha: item.sha,
    size: item.size,
    url: `https://api.github.com/repos/octocat/hello-world/git/blobs/${item.sha}`,
  })),
  truncated: false,
};

export const mockGitHubFileResponse = (content: string) => ({
  type: "file",
  encoding: "base64",
  size: content.length,
  content: Buffer.from(content).toString("base64"),
  sha: "deadbeef",
});
