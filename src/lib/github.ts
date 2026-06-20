import { GitHubParsedUrl, GitHubTreeItem, FileContent, RepoInfo } from "@/types";
import { Octokit } from "@octokit/rest";

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN || undefined,
});

// ─── URL Parser ───────────────────────────────────────────────────────────────

export function parseGitHubUrl(url: string): GitHubParsedUrl {
  const trimmed = url.trim().replace(/\/$/, "");
  const pattern = /^https:\/\/github\.com\/([^/]+)\/([^/]+)$/;
  const match = trimmed.match(pattern);

  if (!match) {
    throw new Error(
      "Geçersiz GitHub URL formatı. Beklenen format: https://github.com/owner/repo"
    );
  }

  return {
    owner: match[1],
    repo: match[2],
  };
}

// ─── Repo Metadata ────────────────────────────────────────────────────────────

export async function getRepoMetadata(
  owner: string,
  repo: string
): Promise<RepoInfo> {
  try {
    const { data } = await octokit.repos.get({ owner, repo });

    return {
      owner,
      name: data.name,
      description: data.description ?? undefined,
      stars: data.stargazers_count,
      language: data.language ?? undefined,
    };
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (error.status === 404) {
      throw new Error(
        "Repository bulunamadı. URL'yi kontrol edin veya repo private olabilir."
      );
    }
    if (error.status === 403) {
      throw new Error(
        "GitHub API rate limit aşıldı veya erişim reddedildi. Daha sonra tekrar deneyin."
      );
    }
    throw new Error(`GitHub API hatası: ${error.message || "Bilinmeyen hata"}`);
  }
}

// ─── File Tree ────────────────────────────────────────────────────────────────

export async function getRepoTree(
  owner: string,
  repo: string
): Promise<GitHubTreeItem[]> {
  try {
    const { data: repoData } = await octokit.repos.get({ owner, repo });
    const defaultBranch = repoData.default_branch;

    const { data } = await octokit.git.getTree({
      owner,
      repo,
      tree_sha: defaultBranch,
      recursive: "1",
    });

    if (data.truncated) {
      console.warn("Repository tree was truncated due to size limits.");
    }

    return (data.tree as GitHubTreeItem[]).filter(
      (item) => item.type === "blob" || item.type === "tree"
    );
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (error.status === 404) {
      throw new Error("Repository bulunamadı veya erişim yok.");
    }
    if (error.status === 403) {
      throw new Error(
        "GitHub API rate limit aşıldı. Lütfen daha sonra tekrar deneyin."
      );
    }
    throw new Error(
      `Dosya ağacı alınamadı: ${error.message || "Bilinmeyen hata"}`
    );
  }
}

// ─── File Content ─────────────────────────────────────────────────────────────

// Tek dosya için maksimum karakter limiti
const MAX_FILE_CHARS = 20_000;

// 50 KB üzerindeki dosyalar için OpenAI'ye tam içerik gönderilmez (madde 2)
const LARGE_FILE_BYTE_LIMIT = 50_000;

export async function getFileContent(
  owner: string,
  repo: string,
  path: string
): Promise<FileContent> {
  try {
    const { data } = await octokit.repos.getContent({ owner, repo, path });

    if (Array.isArray(data) || data.type !== "file") {
      return { path, content: "", truncated: false };
    }

    if (!data.content) {
      return { path, content: "", truncated: false };
    }

    // Dosya boyutu 50KB'yi aşıyorsa sadece özet placeholder döndür
    const fileSizeBytes = data.size ?? 0;
    if (fileSizeBytes > LARGE_FILE_BYTE_LIMIT) {
      const fileName = path.split("/").pop() ?? path;
      return {
        path,
        content: `[BÜYÜK DOSYA — ${Math.round(fileSizeBytes / 1024)}KB] ${fileName}: Bu dosya çok büyük olduğu için içeriği gönderilmedi. Dosya adına ve konumuna göre değerlendirin.`,
        truncated: true,
      };
    }

    const decoded = Buffer.from(data.content, "base64").toString("utf-8");

    if (decoded.length > MAX_FILE_CHARS) {
      return {
        path,
        content: decoded.slice(0, MAX_FILE_CHARS) + "\n\n... [dosya truncate edildi]",
        truncated: true,
      };
    }

    return { path, content: decoded, truncated: false };
  } catch {
    return { path, content: "", truncated: false };
  }
}

// ─── Batch File Contents ──────────────────────────────────────────────────────

// Toplam karakter sınırı — büyük dosyalar placeholder olarak geldiğinden
// limit makul tutulabilir
const MAX_TOTAL_CHARS = 100_000;

export async function getSelectedFileContents(
  owner: string,
  repo: string,
  filePaths: string[]
): Promise<FileContent[]> {
  const results: FileContent[] = [];
  let totalChars = 0;

  // Fetch in parallel batches of 5
  const batchSize = 5;
  for (let i = 0; i < filePaths.length; i += batchSize) {
    const batch = filePaths.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((path) => getFileContent(owner, repo, path))
    );

    for (const file of batchResults) {
      if (totalChars + file.content.length > MAX_TOTAL_CHARS) {
        const remaining = MAX_TOTAL_CHARS - totalChars;
        if (remaining > 500) {
          results.push({
            ...file,
            content:
              file.content.slice(0, remaining) + "\n\n... [limit nedeniyle truncate edildi]",
            truncated: true,
          });
          totalChars = MAX_TOTAL_CHARS;
        }
        break;
      }

      results.push(file);
      totalChars += file.content.length;
    }

    if (totalChars >= MAX_TOTAL_CHARS) break;
  }

  return results;
}

// ─── Tree String Builder ──────────────────────────────────────────────────────

export function buildFileTreeString(items: GitHubTreeItem[]): string {
  const lines: string[] = [];

  const sorted = [...items].sort((a, b) => a.path.localeCompare(b.path));

  for (const item of sorted) {
    const depth = item.path.split("/").length - 1;
    const indent = "  ".repeat(depth);
    const icon = item.type === "tree" ? "📁" : "📄";
    const name = item.path.split("/").pop() ?? item.path;
    lines.push(`${indent}${icon} ${name}`);
  }

  return lines.join("\n");
}
