import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import { GenerationJobRepository } from "../../repositories/GenerationJobRepository";
import { FunctionDocumentationGenerator } from "../../generators/documentation/generators/FunctionDocumentationGenerator";
import { FileDocumentationGenerator } from "../../generators/documentation/generators/FileDocumentationGenerator";
import { DocumentationRepository } from "../../repositories/DocumentationRepository";
import { SubsystemDocumentationGenerator } from "../../generators/documentation/generators/SubsystemDocumentationGenerator";
import { ModuleDocumentationGenerator } from "../../generators/documentation/generators/ModuleDocumentationGenerator";
import { RepositoryDocumentationGenerator } from "../../generators/documentation/generators/RepositoryDocumentationGenerator";


const ANALYZABLE_EXTENSIONS = ["ts", "tsx", "js", "jsx"];

export const runDocumentationGeneration = async (
  projectId: string,
  jobId: string
): Promise<void> => {
  try {
    await GenerationJobRepository.updateStatus(jobId, "RUNNING");

    const files = await FileAnalysisRepository.findByProject(projectId);

    // const analyzableFiles = files.filter((f) =>
    //   ANALYZABLE_EXTENSIONS.includes(f.extension ?? "")  // <<==== giving error
    // );

    const analyzableFiles = files.filter((f) => {
        const ext = f.filePath.split(".").pop() ?? "";
        return ANALYZABLE_EXTENSIONS.includes(ext);
    });

    // ── Phase 1: Function Docs ──────────────────────────────────────────
    const fnGenerator = new FunctionDocumentationGenerator(projectId);
    let fnCompleted = 0;
    let fnFailed = 0;
    let fnTotal = 0;

    for (const file of analyzableFiles) {
      const allFunctions = [
        ...file.functions,
        ...file.classes.flatMap((cls) =>
          cls.methods.map((methodName) => ({
            name: methodName,
            parameters: [],
            returnType: "unknown",
            isAsync: false,
            isExported: false,
          }))
        ),
      ];

      fnTotal += allFunctions.length;

      for (const fn of allFunctions) {
        try {
          await fnGenerator.generateForFunction(file.filePath, fn);
          fnCompleted++;
        } catch {
          fnFailed++;
        }

        // Update progress after every function
        await GenerationJobRepository.updateProgress(jobId, {
          functions: { completed: fnCompleted, total: fnTotal, failed: fnFailed },
        });
      }
    }

    // ── Phase 2: File Docs ──────────────────────────────────────────────
    const fileGenerator = new FileDocumentationGenerator(projectId);
    let fileCompleted = 0;
    let fileFailed = 0;
    const fileTotal = analyzableFiles.filter(
      (f) =>
        f.functions.length > 0 ||
        f.classes.length > 0 ||
        f.exports.length > 0
    ).length;

    for (const file of analyzableFiles) {
      const hasContent =
        file.functions.length > 0 ||
        file.classes.length > 0 ||
        file.exports.length > 0;

      if (!hasContent) continue;

      try {
        await fileGenerator.generateForFile(file.filePath);
        fileCompleted++;
      } catch {
        fileFailed++;
      }

      // Update progress after every file
      await GenerationJobRepository.updateProgress(jobId, {
        files: {
          completed: fileCompleted,
          total: fileTotal,
          failed: fileFailed,
        },
      });
    }


    // ── Phase 3: Subsystem Docs ─────────────────────────────────────────
    // Reads file summaries from Mongo — no raw code
    const subsystemGenerator = new SubsystemDocumentationGenerator(projectId);
    await subsystemGenerator.generateAll();


    // ── Phase 4: Module Docs ────────────────────────────────────────────
    // Reads subsystem summaries from Mongo — no raw code, no file source
    const moduleGenerator = new ModuleDocumentationGenerator(projectId);
    await moduleGenerator.generateAll();


    // ── Phase 5: Repository Docs ────────────────────────────────────────
    // Reads module summaries — never raw code
    const repoGenerator = new RepositoryDocumentationGenerator(projectId);
    await repoGenerator.generateAll();


    await GenerationJobRepository.updateStatus(jobId, "COMPLETED");
  } catch (err) {
    await GenerationJobRepository.updateStatus(
      jobId,
      "FAILED",
      (err as Error).message
    );
  }
};