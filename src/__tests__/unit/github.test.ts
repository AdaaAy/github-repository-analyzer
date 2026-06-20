import { describe, it, expect } from "vitest";
import { parseGitHubUrl, getRepoMetadata, getRepoTree } from "@/lib/github";
import { server } from "../mocks/server";
import { http, HttpResponse } from "msw";

// ─── parseGitHubUrl ───────────────────────────────────────────────────────────

describe("parseGitHubUrl", () => {
  it("geçerli URL'yi parse eder", () => {
    const result = parseGitHubUrl("https://github.com/octocat/hello-world");
    expect(result).toEqual({ owner: "octocat", repo: "hello-world" });
  });

  it("trailing slash'lı URL'yi temizleyip parse eder", () => {
    const result = parseGitHubUrl("https://github.com/octocat/hello-world/");
    expect(result).toEqual({ owner: "octocat", repo: "hello-world" });
  });

  it("başındaki/sonundaki boşlukları temizler", () => {
    const result = parseGitHubUrl("  https://github.com/octocat/hello-world  ");
    expect(result).toEqual({ owner: "octocat", repo: "hello-world" });
  });

  it("boş string → hata fırlatır", () => {
    expect(() => parseGitHubUrl("")).toThrow();
  });

  it("geçersiz format (path içeren URL) → hata fırlatır", () => {
    expect(() =>
      parseGitHubUrl("https://github.com/octocat/hello-world/tree/main")
    ).toThrow();
  });

  it("non-GitHub URL → hata fırlatır", () => {
    expect(() => parseGitHubUrl("https://gitlab.com/octocat/hello-world")).toThrow();
  });

  it("sadece domain → hata fırlatır", () => {
    expect(() => parseGitHubUrl("https://github.com")).toThrow();
  });

  it("protokol eksik → hata fırlatır", () => {
    expect(() => parseGitHubUrl("github.com/octocat/hello-world")).toThrow();
  });
});

// ─── getRepoMetadata ──────────────────────────────────────────────────────────

describe("getRepoMetadata", () => {
  it("başarılı yanıtta RepoInfo döner", async () => {
    const result = await getRepoMetadata("octocat", "hello-world");
    expect(result.owner).toBe("octocat");
    expect(result.name).toBe("hello-world");
    expect(result.stars).toBeTypeOf("number");
  });

  it("404 → 'bulunamadı' hatası fırlatır", async () => {
    await expect(getRepoMetadata("octocat", "not-found")).rejects.toThrow(
      /bulunamad/i
    );
  });

  it("403 → 'rate limit' hatası fırlatır", async () => {
    await expect(getRepoMetadata("octocat", "rate-limited")).rejects.toThrow(
      /rate limit/i
    );
  });
});

// ─── getRepoTree ──────────────────────────────────────────────────────────────

describe("getRepoTree", () => {
  it("başarılı yanıtta GitHubTreeItem[] döner", async () => {
    const result = await getRepoTree("octocat", "hello-world");
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    // Her item'da path ve type alanı olmalı
    for (const item of result) {
      expect(item).toHaveProperty("path");
      expect(item).toHaveProperty("type");
      expect(["blob", "tree"]).toContain(item.type);
    }
  });

  it("404 → hata fırlatır", async () => {
    await expect(getRepoTree("octocat", "not-found")).rejects.toThrow();
  });

  it("403 → rate limit hatası fırlatır", async () => {
    await expect(getRepoTree("octocat", "rate-limited")).rejects.toThrow(
      /rate limit/i
    );
  });

  it("truncated tree → hata fırlatmaz, array döner", async () => {
    server.use(
      http.get(
        "https://api.github.com/repos/:owner/:repo/git/trees/:sha",
        () => {
          return HttpResponse.json({
            sha: "main",
            url: "",
            tree: [{ path: "README.md", type: "blob", sha: "abc1" }],
            truncated: true,
          });
        }
      )
    );
    const result = await getRepoTree("octocat", "hello-world");
    expect(Array.isArray(result)).toBe(true);
  });
});
