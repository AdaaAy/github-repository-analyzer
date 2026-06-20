import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { server } from "../mocks/server";
import { http, HttpResponse } from "msw";

const REQUIRED_SECTIONS = ["summary", "architecture", "readme", "potentialBugs", "suggestions"];

describe("analyzeRepository", () => {
  let analyzeRepository: typeof import("@/lib/analyzer").analyzeRepository;

  beforeEach(async () => {
    process.env.OPENAI_API_KEY = "test-api-key-123";
    process.env.OPENAI_BASE_URL = "https://api.openai.com/v1";
    const mod = await import("@/lib/analyzer");
    analyzeRepository = mod.analyzeRepository;
  });

  afterEach(() => {
    vi.resetModules();
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_BASE_URL;
  });

  // ─── Başarılı akış ──────────────────────────────────────────────────────────

  it("tam akış başarıyla tamamlanır ve success: true döner", async () => {
    const result = await analyzeRepository(
      "https://github.com/octocat/hello-world",
      "tr"
    );
    expect(result.success).toBe(true);
  });

  it("sonuç 'report' string içerir", async () => {
    const result = await analyzeRepository(
      "https://github.com/octocat/hello-world",
      "en"
    );
    expect(typeof result.report).toBe("string");
    expect(result.report.length).toBeGreaterThan(0);
  });

  it("sonuç 'repo' metadata içerir (owner, name)", async () => {
    const result = await analyzeRepository(
      "https://github.com/octocat/hello-world",
      "tr"
    );
    expect(result.repo).toBeDefined();
    expect(result.repo.owner).toBe("octocat");
    expect(result.repo.name).toBe("hello-world");
  });

  it("sonuç 'selectedFiles' array içerir", async () => {
    const result = await analyzeRepository(
      "https://github.com/octocat/hello-world",
      "tr"
    );
    expect(Array.isArray(result.selectedFiles)).toBe(true);
    expect(result.selectedFiles.length).toBeGreaterThan(0);
  });

  it("rapor gerekli bölümleri içerir", async () => {
    const result = await analyzeRepository(
      "https://github.com/octocat/hello-world",
      "en"
    );
    const lower = result.report.toLowerCase();
    for (const section of REQUIRED_SECTIONS) {
      expect(lower, `"${section}" bölümü raporda eksik`).toContain(
        section.toLowerCase()
      );
    }
  });

  // ─── Hata senaryoları ───────────────────────────────────────────────────────

  it("geçersiz URL → parse hatası fırlatır", async () => {
    await expect(
      analyzeRepository("https://notgithub.com/octocat/repo", "tr")
    ).rejects.toThrow();
  });

  it("boş URL → hata fırlatır", async () => {
    await expect(analyzeRepository("", "tr")).rejects.toThrow();
  });

  it("repo bulunamadı (404) → anlamlı hata fırlatır", async () => {
    await expect(
      analyzeRepository("https://github.com/octocat/not-found", "tr")
    ).rejects.toThrow(/bulunamad/i);
  });

  it("çok büyük repo (sadece binary dosyalar) → 'uygun dosya bulunamadı' hatası", async () => {
    // Tree sadece binary dosyalar içeriyor
    server.use(
      http.get(
        "https://api.github.com/repos/:owner/:repo/git/trees/:sha",
        () => {
          return HttpResponse.json({
            sha: "main",
            url: "",
            tree: [
              { path: "logo.png", type: "blob", sha: "s1", size: 9999 },
              { path: "video.mp4", type: "blob", sha: "s2", size: 50000 },
              { path: "app.exe", type: "blob", sha: "s3", size: 1000 },
            ],
            truncated: false,
          });
        }
      )
    );
    await expect(
      analyzeRepository("https://github.com/octocat/hello-world", "tr")
    ).rejects.toThrow(/uygun dosya|analiz/i);
  });
});
