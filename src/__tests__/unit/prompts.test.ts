import { describe, it, expect } from "vitest";
import { buildSystemPrompt, buildAnalysisPrompt } from "@/lib/prompts";
import { mockRepoInfo, mockFileContents } from "../mocks/fixtures";

// ─── buildSystemPrompt ────────────────────────────────────────────────────────

describe("buildSystemPrompt", () => {
  it("'tr' → Türkçe içerik döner", () => {
    const prompt = buildSystemPrompt("tr");
    expect(typeof prompt).toBe("string");
    expect(prompt.length).toBeGreaterThan(0);
    // Türkçe prompt'ta beklenen Türkçe kelimeler
    expect(prompt.toLowerCase()).toMatch(/türkçe|analist|analiz/);
  });

  it("'en' → İngilizce içerik döner", () => {
    const prompt = buildSystemPrompt("en");
    expect(typeof prompt).toBe("string");
    expect(prompt.length).toBeGreaterThan(0);
    // İngilizce prompt'ta beklenen İngilizce kelimeler
    expect(prompt.toLowerCase()).toMatch(/english|analyst|analysis/);
  });

  it("TR ve EN prompt'lar farklıdır", () => {
    expect(buildSystemPrompt("tr")).not.toBe(buildSystemPrompt("en"));
  });
});

// ─── buildAnalysisPrompt ──────────────────────────────────────────────────────

describe("buildAnalysisPrompt", () => {
  const fileTree = "📁 src\n  📄 index.ts\n📄 README.md";
  const selectedFiles = ["README.md", "src/index.ts"];

  it("repo adını (owner/name) içerir", () => {
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      selectedFiles,
      mockFileContents,
      "tr"
    );
    expect(prompt).toContain(mockRepoInfo.owner);
    expect(prompt).toContain(mockRepoInfo.name);
  });

  it("seçilen dosya listesini içerir", () => {
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      selectedFiles,
      mockFileContents,
      "tr"
    );
    for (const file of selectedFiles) {
      expect(prompt).toContain(file);
    }
  });

  it("dosya içeriklerini içerir", () => {
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      selectedFiles,
      mockFileContents,
      "tr"
    );
    // En az bir dosyanın içeriği prompt'ta yer almalı
    expect(prompt).toContain("README.md");
    expect(prompt).toContain("Hello World");
  });

  it("file tree string'ini içerir", () => {
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      selectedFiles,
      mockFileContents,
      "en"
    );
    expect(prompt).toContain("index.ts");
  });

  it("'tr' dil → Türkçe instruction içerir", () => {
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      selectedFiles,
      mockFileContents,
      "tr"
    );
    expect(prompt.toLowerCase()).toMatch(/türkçe/);
  });

  it("'en' dil → İngilizce instruction içerir", () => {
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      selectedFiles,
      mockFileContents,
      "en"
    );
    expect(prompt.toLowerCase()).toMatch(/english/);
  });

  it("boş dosya listesi → hata fırlatmaz", () => {
    expect(() =>
      buildAnalysisPrompt(mockRepoInfo, fileTree, [], [], "en")
    ).not.toThrow();
  });

  it("truncated dosya → '(truncated)' işareti prompt'ta yer alır", () => {
    const truncatedFiles = [
      { path: "bigfile.ts", content: "// large file...", truncated: true },
    ];
    const prompt = buildAnalysisPrompt(
      mockRepoInfo,
      fileTree,
      ["bigfile.ts"],
      truncatedFiles,
      "en"
    );
    expect(prompt).toContain("truncated");
  });
});
