import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { FunctionDocumentationGenerator } from "./FunctionDocumentationGenerator";

interface FileFunctionDocsSummary {
  filePath: string;
  total: number;
  completed: number;
  failed: number;
}

export const generateFunctionDocsForFile = async (
  projectId: string,
  filePath: string
): Promise<FileFunctionDocsSummary> => {
  const fileAnalysis = await FileAnalysisRepository.findByFile(
    projectId,
    filePath
  );

  if (!fileAnalysis) {
    throw new Error(`No analysis found for file: ${filePath}`);
  }

  const generator = new FunctionDocumentationGenerator(projectId);
  let completed = 0;
  let failed = 0;

  const allFunctions = [
    // standalone functions
    ...fileAnalysis.functions.map((fn) => ({ fn, parentClass: undefined })),
    // class methods
    ...fileAnalysis.classes.flatMap((cls) =>
      cls.methods.map((methodName) => {
        const fn = fileAnalysis.functions.find((f) => f.name === methodName) ?? {
          name: methodName,
          parameters: [],
          returnType: "unknown",
          isAsync: false,
          isExported: false,
        };
        return { fn, parentClass: cls };
      })
    ),
  ];

  for (const { fn, parentClass } of allFunctions) {
    const referenceId = `${filePath}::${fn.name}`;

    // Mark as GENERATING before calling AI
    await DocumentationRepository.updateStatus(
      projectId,
      "function",
      referenceId,
      "GENERATING"
    );

    try {
      await generator.generateForFunction(filePath, fn, parentClass);
      completed++;
      console.log(`  ✓ ${fn.name}`);
    } catch (err) {
      // Mark as FAILED so it can be retried later
      await DocumentationRepository.updateStatus(
        projectId,
        "function",
        referenceId,
        "FAILED"
      );
      failed++;
      console.error(`  ✗ ${fn.name}:`, (err as Error).message);
    }
  }

  return {
    filePath,
    total: allFunctions.length,
    completed,
    failed,
  };
};