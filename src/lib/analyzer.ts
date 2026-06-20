import { parseGitHubUrl, getRepoMetadata, getRepoTree, getSelectedFileContents, buildFileTreeString } from "./github";
import { selectImportantFiles } from "./fileSelector";
import { generateAnalysis } from "./openai";
import { AnalyzeSuccessResponse } from "@/types";

export async function analyzeRepository(
  repoUrl: string,
  language: "tr" | "en"
): Promise<AnalyzeSuccessResponse> {
  // 1. Parse URL
  const { owner, repo } = parseGitHubUrl(repoUrl);

  // 2. Get repo metadata
  const repoInfo = await getRepoMetadata(owner, repo);

  // 3. Get file tree
  const treeItems = await getRepoTree(owner, repo);

  // 4. Select important files
  const selectedFilePaths = selectImportantFiles(treeItems);

  if (selectedFilePaths.length === 0) {
    throw new Error(
      "Bu repoda analiz edilebilecek uygun dosya bulunamadı. Repository boş veya yalnızca binary dosyalar içeriyor olabilir."
    );
  }

  // 5. Build file tree string (only blob items for display)
  const fileTree = buildFileTreeString(treeItems.slice(0, 500));

  // 6. Fetch file contents
  const fileContents = await getSelectedFileContents(owner, repo, selectedFilePaths);

  // 7. Generate analysis with OpenAI
  const report = await generateAnalysis(
    repoInfo,
    fileTree,
    selectedFilePaths,
    fileContents,
    language
  );

  return {
    success: true,
    report,
    repo: repoInfo,
    selectedFiles: selectedFilePaths,
    fileTree,
  };
}
