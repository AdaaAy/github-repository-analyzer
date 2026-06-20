import { GitHubTreeItem, ScoredFile } from "@/types";

// ─── Exclude Patterns ─────────────────────────────────────────────────────────

const EXCLUDED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "coverage",
  "out",
  ".cache",
  ".vercel",
  "turbo",
  ".turbo",
  "__pycache__",
  ".pytest_cache",
  "vendor",
  "target",      // Rust/Java
  ".gradle",
  ".idea",
  ".vscode",
]);

const EXCLUDED_FILES = new Set([
  ".DS_Store",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
  "composer.lock",
  "Gemfile.lock",
  "poetry.lock",
  "Cargo.lock",
]);

const EXCLUDED_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico",
  ".pdf", ".zip", ".tar", ".gz", ".mp4", ".mov", ".mp3", ".wav",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".exe", ".dll", ".so", ".dylib",
  ".pyc", ".pyo",
  ".map",
]);

const EXCLUDED_ENV_FILES = new Set([
  ".env", ".env.local", ".env.production", ".env.development",
  ".env.staging", ".env.test",
]);

// ─── Priority Patterns ────────────────────────────────────────────────────────

const HIGH_PRIORITY_FILES: { pattern: RegExp | string; score: number }[] = [
  // Root config / docs
  { pattern: "README.md", score: 100 },
  { pattern: "package.json", score: 95 },
  { pattern: "tsconfig.json", score: 80 },
  { pattern: "tsconfig.base.json", score: 78 },
  { pattern: "next.config.js", score: 85 },
  { pattern: "next.config.ts", score: 85 },
  { pattern: "next.config.mjs", score: 85 },
  { pattern: "vite.config.ts", score: 85 },
  { pattern: "vite.config.js", score: 85 },
  { pattern: "tailwind.config.ts", score: 70 },
  { pattern: "tailwind.config.js", score: 70 },
  { pattern: ".env.example", score: 60 },
  // DB / Schema
  { pattern: "prisma/schema.prisma", score: 90 },
  { pattern: "drizzle.config.ts", score: 82 },
  { pattern: "schema.prisma", score: 88 },
  // Entry points
  { pattern: "src/app/page.tsx", score: 90 },
  { pattern: "src/app/layout.tsx", score: 88 },
  { pattern: "src/main.tsx", score: 90 },
  { pattern: "src/index.tsx", score: 90 },
  { pattern: "src/App.tsx", score: 88 },
  { pattern: "src/main.ts", score: 88 },
  { pattern: "src/index.ts", score: 88 },
  { pattern: "pages/index.tsx", score: 90 },
  { pattern: "pages/index.ts", score: 88 },
  { pattern: "app/page.tsx", score: 90 },
  { pattern: "app/layout.tsx", score: 88 },
  // Middleware / server
  { pattern: "middleware.ts", score: 75 },
  { pattern: "src/middleware.ts", score: 75 },
  { pattern: "server.ts", score: 82 },
  { pattern: "index.ts", score: 72 },
  { pattern: "main.ts", score: 72 },
  { pattern: "app.ts", score: 72 },
  // Regex patterns
  { pattern: /^pages\/api\//i, score: 88 },
  { pattern: /^src\/app\/api\//i, score: 88 },
  { pattern: /^src\/api\//i, score: 87 },
  { pattern: /^src\/pages\//i, score: 85 },
  { pattern: /^src\/routes\//i, score: 85 },
  { pattern: /^routes\//i, score: 82 },
  { pattern: /^app\/api\//i, score: 88 },
  { pattern: /^convex\//i, score: 86 },
  { pattern: /^src\/server\//i, score: 80 },
  { pattern: /^src\/lib\//i, score: 75 },
  { pattern: /^src\/utils\//i, score: 72 },
  { pattern: /^src\/hooks\//i, score: 70 },
  { pattern: /^src\/components\//i, score: 65 },
  { pattern: /^src\/types\//i, score: 68 },
  { pattern: /^controllers\//i, score: 76 },
  { pattern: /^services\//i, score: 74 },
  { pattern: /^models\//i, score: 72 },
];

// MVP analizinde maksimum 25 dosya (madde 4)
const MAX_FILES = 25;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getExtension(path: string): string {
  const dot = path.lastIndexOf(".");
  if (dot === -1) return "";
  return path.slice(dot).toLowerCase();
}

function getFileName(path: string): string {
  return path.split("/").pop() ?? path;
}

function isExcluded(path: string): boolean {
  const parts = path.split("/");

  // Herhangi bir üst dizin excluded listesindeyse hariç tut (madde 1)
  for (const part of parts.slice(0, -1)) {
    if (EXCLUDED_DIRS.has(part)) return true;
  }

  const fileName = getFileName(path);

  // Lock & build artifact dosyaları (madde 3)
  if (EXCLUDED_FILES.has(fileName)) return true;

  // Env dosyaları
  if (EXCLUDED_ENV_FILES.has(fileName)) return true;

  // Binary / media uzantıları
  const ext = getExtension(path);
  if (EXCLUDED_EXTENSIONS.has(ext)) return true;

  return false;
}

function scoreFile(path: string): number {
  let maxScore = 0;

  for (const { pattern, score } of HIGH_PRIORITY_FILES) {
    if (typeof pattern === "string") {
      if (path === pattern || getFileName(path) === pattern) {
        maxScore = Math.max(maxScore, score);
      }
    } else {
      if (pattern.test(path)) {
        maxScore = Math.max(maxScore, score);
      }
    }
  }

  // Genel kod dosyaları için minimum puan
  if (maxScore === 0) {
    const ext = getExtension(path);
    if ([".ts", ".tsx", ".js", ".jsx"].includes(ext)) maxScore = 10;
    else if ([".json", ".yaml", ".yml", ".toml"].includes(ext)) maxScore = 5;
    else if ([".prisma", ".graphql", ".gql"].includes(ext)) maxScore = 15;
    else if ([".py", ".go", ".rs", ".java", ".rb"].includes(ext)) maxScore = 8;
  }

  return maxScore;
}

// ─── Main Selector ────────────────────────────────────────────────────────────

export function selectImportantFiles(tree: GitHubTreeItem[]): string[] {
  const files = tree.filter((item) => item.type === "blob");

  const scored: ScoredFile[] = files
    .filter((item) => !isExcluded(item.path))
    .map((item) => ({
      path: item.path,
      score: scoreFile(item.path),
    }))
    .filter((f) => f.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, MAX_FILES).map((f) => f.path);
}
