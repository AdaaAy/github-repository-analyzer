import { describe, it, expect } from "vitest";
import { selectImportantFiles } from "@/lib/fileSelector";
import { GitHubTreeItem } from "@/types";
import { mockTreeItems } from "../mocks/fixtures";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeTree(paths: string[], type: "blob" | "tree" = "blob"): GitHubTreeItem[] {
  return paths.map((path, i) => ({ path, type, sha: `sha${i}`, size: 500 }));
}

// ─── selectImportantFiles ─────────────────────────────────────────────────────

describe("selectImportantFiles", () => {
  it("önemli dosyaları seçer (README.md, package.json öncelikli)", () => {
    const result = selectImportantFiles(mockTreeItems);
    expect(result).toContain("README.md");
    expect(result).toContain("package.json");
  });

  it("boş tree → boş array döner", () => {
    expect(selectImportantFiles([])).toEqual([]);
  });

  it("sadece tree (klasör) öğeleri → boş array döner", () => {
    const onlyDirs = makeTree(["src", "lib", "components"], "tree");
    expect(selectImportantFiles(onlyDirs)).toEqual([]);
  });

  it("maksimum 25 dosya döner", () => {
    const manyFiles = Array.from({ length: 50 }, (_, i) =>
      ({ path: `src/file${i}.ts`, type: "blob" as const, sha: `sha${i}`, size: 100 })
    );
    const result = selectImportantFiles(manyFiles);
    expect(result.length).toBeLessThanOrEqual(25);
  });

  // ─── Excluded directories ───────────────────────────────────────────────────

  it("node_modules içindeki dosyaları dışlar", () => {
    const files = makeTree([
      "src/index.ts",
      "node_modules/lodash/index.js",
      "node_modules/.cache/something.json",
    ]);
    const result = selectImportantFiles(files);
    expect(result.every((p) => !p.startsWith("node_modules/"))).toBe(true);
  });

  it(".git içindeki dosyaları dışlar", () => {
    const files = makeTree(["README.md", ".git/config", ".git/HEAD"]);
    const result = selectImportantFiles(files);
    expect(result.every((p) => !p.startsWith(".git/"))).toBe(true);
  });

  it("dist içindeki dosyaları dışlar", () => {
    const files = makeTree(["src/app.ts", "dist/bundle.js", "dist/main.js"]);
    const result = selectImportantFiles(files);
    expect(result.every((p) => !p.startsWith("dist/"))).toBe(true);
  });

  it("build içindeki dosyaları dışlar", () => {
    const files = makeTree(["package.json", "build/index.js", "build/app.js"]);
    const result = selectImportantFiles(files);
    expect(result.every((p) => !p.startsWith("build/"))).toBe(true);
  });

  it(".next içindeki dosyaları dışlar", () => {
    const files = makeTree(["src/page.tsx", ".next/server/app.js", ".next/cache/manifest.json"]);
    const result = selectImportantFiles(files);
    expect(result.every((p) => !p.startsWith(".next/"))).toBe(true);
  });

  it("coverage içindeki dosyaları dışlar", () => {
    const files = makeTree(["src/index.ts", "coverage/lcov.info", "coverage/index.html"]);
    const result = selectImportantFiles(files);
    expect(result.every((p) => !p.startsWith("coverage/"))).toBe(true);
  });

  // ─── Excluded lock files ────────────────────────────────────────────────────

  it("package-lock.json'u dışlar", () => {
    const files = makeTree(["package.json", "package-lock.json"]);
    const result = selectImportantFiles(files);
    expect(result).not.toContain("package-lock.json");
  });

  it("yarn.lock'u dışlar", () => {
    const files = makeTree(["package.json", "yarn.lock"]);
    const result = selectImportantFiles(files);
    expect(result).not.toContain("yarn.lock");
  });

  it("pnpm-lock.yaml'ı dışlar", () => {
    const files = makeTree(["package.json", "pnpm-lock.yaml"]);
    const result = selectImportantFiles(files);
    expect(result).not.toContain("pnpm-lock.yaml");
  });

  it("bun.lockb'yi dışlar", () => {
    const files = makeTree(["package.json", "bun.lockb"]);
    const result = selectImportantFiles(files);
    expect(result).not.toContain("bun.lockb");
  });

  // ─── Excluded binary/image/video extensions ─────────────────────────────────

  it("resim dosyalarını dışlar (.png, .jpg, .gif, .webp, .svg, .ico)", () => {
    const files = makeTree([
      "src/index.ts",
      "public/logo.png",
      "assets/photo.jpg",
      "assets/anim.gif",
      "public/icon.webp",
      "public/logo.svg",
      "public/favicon.ico",
    ]);
    const result = selectImportantFiles(files);
    const imageExts = [".png", ".jpg", ".gif", ".webp", ".svg", ".ico"];
    expect(result.every((p) => !imageExts.some((ext) => p.endsWith(ext)))).toBe(true);
  });

  it("video/ses dosyalarını dışlar (.mp4, .mov, .mp3, .wav)", () => {
    const files = makeTree([
      "src/index.ts",
      "assets/promo.mp4",
      "assets/clip.mov",
      "assets/sound.mp3",
      "assets/audio.wav",
    ]);
    const result = selectImportantFiles(files);
    const mediaExts = [".mp4", ".mov", ".mp3", ".wav"];
    expect(result.every((p) => !mediaExts.some((ext) => p.endsWith(ext)))).toBe(true);
  });

  it("binary dosyaları dışlar (.exe, .dll, .so, .dylib)", () => {
    const files = makeTree([
      "src/main.ts",
      "bin/app.exe",
      "lib/module.dll",
      "lib/module.so",
      "lib/module.dylib",
    ]);
    const result = selectImportantFiles(files);
    const binaryExts = [".exe", ".dll", ".so", ".dylib"];
    expect(result.every((p) => !binaryExts.some((ext) => p.endsWith(ext)))).toBe(true);
  });

  it("sadece binary/image dosyaları → boş array döner", () => {
    const files = makeTree([
      "logo.png",
      "photo.jpg",
      "video.mp4",
      "app.exe",
    ]);
    expect(selectImportantFiles(files)).toEqual([]);
  });

  // ─── Priority ordering ──────────────────────────────────────────────────────

  it("README.md her zaman package.json'dan önce gelir (score sıralaması)", () => {
    const files = makeTree(["package.json", "README.md", "src/index.ts"]);
    const result = selectImportantFiles(files);
    const readmeIdx = result.indexOf("README.md");
    const pkgIdx = result.indexOf("package.json");
    expect(readmeIdx).toBeLessThan(pkgIdx);
  });
});
