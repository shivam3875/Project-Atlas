import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { FileDocumentationGenerator } from "./FileDocumentationGenerator";

interface AllFilesDocSummary {
  total: number;
  completed: number;
  failed: number;
  skipped: number;
}

export const generateAllFileDocs = async (
  projectId: string
): Promise<AllFilesDocSummary> => {
  const files = await FileAnalysisRepository.findByProject(projectId);
  const generator = new FileDocumentationGenerator(projectId);

  let completed = 0;
  let failed = 0;
  let skipped = 0;

  for (const file of files) {
    // Skip files with no functions AND no classes AND no exports
    // They're likely config/index files with nothing meaningful to document
    const hasContent =
      file.functions.length > 0 ||
      file.classes.length > 0 ||
      file.exports.length > 0;

    if (!hasContent) {
      skipped++;
      console.log(`  ⊘ skipped: ${file.filePath}`);
      continue;
    }

    try {
      await generator.generateForFile(file.filePath);
      completed++;
      console.log(`  ✓ ${file.filePath}`);
    } catch (err) {
      failed++;
      console.error(`  ✗ ${file.filePath}:`, (err as Error).message);
    }
  }

  return { total: files.length, completed, failed, skipped };
};