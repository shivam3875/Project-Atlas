import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { FunctionDocumentationGenerator } from "./FunctionDocumentationGenerator";

interface AllFunctionsSummary {
  total: number;
  generated: number;
  failed: number;
}

export const generateAllFunctionDocs = async (
  projectId: string
): Promise<AllFunctionsSummary> => {
  const files = await FileAnalysisRepository.findByProject(projectId);
  const generator = new FunctionDocumentationGenerator(projectId);

  let generated = 0;
  let failed = 0;
  let total = 0;

  for (const file of files) {
    // Functions inside classes
    for (const cls of file.classes) {
      for (const methodName of cls.methods) {
        const fn = file.functions.find((f) => f.name === methodName) ?? {
          name: methodName,
          parameters: [],
          returnType: "unknown",
          isAsync: false,
          isExported: false,
        };

        total++;
        try {
          await generator.generateForFunction(file.filePath, fn, cls);
          generated++;
          console.log(`✓ ${cls.name}.${methodName}`);
        } catch (err) {
          failed++;
          console.error(`✗ ${cls.name}.${methodName}:`, (err as Error).message);
        }
      }
    }

    // Standalone functions
    for (const fn of file.functions) {
      total++;
      try {
        await generator.generateForFunction(file.filePath, fn);
        generated++;
        console.log(`✓ ${fn.name}`);
      } catch (err) {
        failed++;
        console.error(`✗ ${fn.name}:`, (err as Error).message);
      }
    }
  }

  return { total, generated, failed };
};