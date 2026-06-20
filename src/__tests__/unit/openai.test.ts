import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { server } from "../mocks/server";
import {
  rateLimitHandler,
  unauthorizedHandler,
  emptyResponseHandler,
} from "../mocks/handlers";
import { mockRepoInfo, mockFileContents, mockAnalysisText } from "../mocks/fixtures";

// generateAnalysis imports the OpenAI client at module level which reads env vars.
// We set required env vars before importing.
const REQUIRED_SECTIONS = ["summary", "architecture", "readme", "potentialBugs", "suggestions"];

describe("generateAnalysis", () => {
  let generateAnalysis: typeof import("@/lib/openai").generateAnalysis;

  beforeEach(async () => {
    // Set API key before each test
    process.env.OPENAI_API_KEY = "test-api-key-123";
    process.env.OPENAI_BASE_URL = "https://api.openai.com/v1";
    // Dynamic import to pick up env vars fresh
    const mod = await import("@/lib/openai");
    generateAnalysis = mod.generateAnalysis;
  });

  afterEach(() => {
    vi.resetModules();
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_BASE_URL;
  });

  it("başarılı yanıt → string döner", async () => {
    const result = await generateAnalysis(
      mockRepoInfo,
      "📄 README.md\n📄 package.json",
      ["README.md", "package.json"],
      mockFileContents,
      "tr"
    );
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("başarılı yanıt → gerekli bölümler metinde var", async () => {
    const result = await generateAnalysis(
      mockRepoInfo,
      "📄 README.md",
      ["README.md"],
      mockFileContents,
      "en"
    );
    const lower = result.toLowerCase();
    for (const section of REQUIRED_SECTIONS) {
      expect(lower, `"${section}" bölümü eksik`).toContain(section.toLowerCase());
    }
  });

  it("mock analiz metni beklenen bölümleri içerir", () => {
    // Fixture kontrolü — test verisi doğru mu?
    const lower = mockAnalysisText.toLowerCase();
    for (const section of REQUIRED_SECTIONS) {
      expect(lower, `fixture'da "${section}" bölümü eksik`).toContain(
        section.toLowerCase()
      );
    }
  });

  it("OPENAI_API_KEY eksik → hata fırlatır", async () => {
    delete process.env.OPENAI_API_KEY;
    vi.resetModules();
    const { generateAnalysis: freshFn } = await import("@/lib/openai");
    await expect(
      freshFn(
        mockRepoInfo,
        "📄 README.md",
        ["README.md"],
        mockFileContents,
        "tr"
      )
    ).rejects.toThrow(/OPENAI_API_KEY/i);
  });

  it("401 yanıt → 'API anahtarı geçersiz' hatası", async () => {
    server.use(unauthorizedHandler);
    await expect(
      generateAnalysis(
        mockRepoInfo,
        "📄 README.md",
        ["README.md"],
        mockFileContents,
        "tr"
      )
    ).rejects.toThrow(/API anahtar|invalid|unauthorized/i);
  });

  it("boş content → 'boş yanıt' hatası", async () => {
    server.use(emptyResponseHandler);
    await expect(
      generateAnalysis(
        mockRepoInfo,
        "📄 README.md",
        ["README.md"],
        mockFileContents,
        "tr"
      )
    ).rejects.toThrow(/boş/i);
  });
});
