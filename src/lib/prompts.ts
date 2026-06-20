import { FileContent, RepoInfo } from "@/types";

const SECTION_HEADERS_TR = `
1. Projenin Genel Amacı
2. Kullanılan Teknolojiler
3. Klasör Yapısı
4. Mimari Nasıl Çalışıyor?
5. Önemli Dosyalar
6. Bug / Güvenlik / Kötü Pratikler
7. README Oluşturma veya İyileştirme
8. Geliştirme Önerileri
9. Yeni Başlayan İçin Rehber
10. Öncelikli Aksiyon Listesi
`.trim();

const SECTION_HEADERS_EN = `
1. Project Overview
2. Technologies Used
3. Folder Structure
4. How the Architecture Works
5. Important Files
6. Bugs / Security / Bad Practices
7. README Creation or Improvement
8. Development Suggestions
9. Beginner's Guide
10. Priority Action List
`.trim();

export function buildSystemPrompt(language: "tr" | "en"): string {
  if (language === "tr") {
    return `Sen deneyimli bir yazılım mimarı ve teknik analistsin. 
GitHub repoları hakkında kapsamlı, derinlemesine teknik analizler yapıyorsun.
Analizlerini her zaman Türkçe olarak yazıyorsun.
Markdown formatında, zengin yapılandırılmış ve okunaklı raporlar üretiyorsun.
Kod örneklerini, tablolar ve madde işaretli listeleri etkin şekilde kullanıyorsun.`;
  }

  return `You are an experienced software architect and technical analyst.
You produce comprehensive, in-depth technical analyses of GitHub repositories.
You always write your analyses in English.
You produce well-structured, readable reports in Markdown format.
You make effective use of code examples, tables, and bullet-pointed lists.`;
}

export function buildAnalysisPrompt(
  repo: RepoInfo,
  fileTree: string,
  selectedFiles: string[],
  fileContents: FileContent[],
  language: "tr" | "en"
): string {
  const sectionHeaders =
    language === "tr" ? SECTION_HEADERS_TR : SECTION_HEADERS_EN;

  const filesSection = fileContents
    .map(
      (f) =>
        `### ${f.path}${f.truncated ? " *(truncated)*" : ""}\n\`\`\`\n${f.content}\n\`\`\``
    )
    .join("\n\n");

  const metaSection = [
    `**Repository:** ${repo.owner}/${repo.name}`,
    repo.description ? `**Description:** ${repo.description}` : null,
    repo.stars !== undefined ? `**Stars:** ${repo.stars}` : null,
    repo.language ? `**Primary Language:** ${repo.language}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const langInstruction =
    language === "tr"
      ? "Raporunu Türkçe yaz."
      : "Write your report in English.";

  return `${langInstruction}

## Repository Metadata
${metaSection}

## File Tree (Partial)
\`\`\`
${fileTree.slice(0, 8000)}${fileTree.length > 8000 ? "\n... [truncated]" : ""}
\`\`\`

## Selected Files for Analysis (${selectedFiles.length} files)
${selectedFiles.map((f, i) => `${i + 1}. ${f}`).join("\n")}

## File Contents

${filesSection}

---

${
  language === "tr"
    ? `Yukarıdaki repo bilgilerini analiz ederek aşağıdaki bölümleri içeren kapsamlı bir teknik rapor oluştur.
Her bölüm için uygun emoji ve başlık kullan. Raporun her bölümü detaylı, somut ve uygulanabilir bilgiler içermeli.

Kesin olarak şu bölümleri kullan (numaralar ve başlıklar AYNEN böyle olsun):

${sectionHeaders}

**Önemli notlar:**
- Her bölüm en az 3-5 madde veya paragraf içermeli
- Kod örnekleri verirken gerçek dosya içeriklerinden al
- "Bug / Güvenlik / Kötü Pratikler" bölümünde konkret sorunları belgele
- "README Oluşturma veya İyileştirme" bölümünde hazır kullanılabilir bir README taslağı sun
- "Öncelikli Aksiyon Listesi" bölümünde öncelik sırasına göre numaralı liste yap`
    : `Analyze the repository information above and produce a comprehensive technical report containing the following sections.
Use appropriate emoji and headings for each section. Each section should contain detailed, concrete, and actionable information.

Use exactly these sections (numbers and headings EXACTLY as shown):

${sectionHeaders}

**Important notes:**
- Each section should contain at least 3-5 items or paragraphs
- When giving code examples, draw from the actual file contents
- Document concrete issues in the "Bugs / Security / Bad Practices" section
- Present a ready-to-use README draft in the "README Creation or Improvement" section
- Create a numbered list ordered by priority in the "Priority Action List" section`
}`;
}
