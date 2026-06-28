import { addFunctionDocJob } from "../queues/function.queue";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import type { FunctionDocJob } from "../../types/jobs";

export class FunctionDocProducer {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  // Enqueue a single function
  async enqueueFunctionDoc(
    filePath: string,
    functionName: string,
    parentClassName?: string
  ): Promise<void> {
    const job: FunctionDocJob = {
      projectId: this.projectId,
      filePath,
      functionName,
      parentClassName,
    };

    await addFunctionDocJob(job);
  }

  // Enqueue all functions in a single file
  async enqueueFileFunctions(filePath: string): Promise<number> {
    const fileAnalysis = await FileAnalysisRepository.findByFile(
      this.projectId,
      filePath
    );

    if (!fileAnalysis) {
      throw new Error(`No analysis found for: ${filePath}`);
    }

    let enqueued = 0;

    // Standalone functions
    for (const fn of fileAnalysis.functions) {
      await this.enqueueFunctionDoc(filePath, fn.name);
      enqueued++;
    }

    // Class methods
    for (const cls of fileAnalysis.classes) {
      for (const methodName of cls.methods) {
        await this.enqueueFunctionDoc(filePath, methodName, cls.name);
        enqueued++;
      }
    }

    return enqueued;
  }

  // Enqueue all functions across entire project
  async enqueueAllProjectFunctions(): Promise<{
    filesProcessed: number;
    functionsEnqueued: number;
  }> {
    const ANALYZABLE_EXTENSIONS = ["ts", "tsx", "js", "jsx"];
    const files = await FileAnalysisRepository.findByProject(this.projectId);
    const analyzableFiles = files.filter((f) => {
      const ext = f.filePath.split(".").pop() ?? "";
      return ANALYZABLE_EXTENSIONS.includes(ext);
    });

    let functionsEnqueued = 0;

    for (const file of analyzableFiles) {
      const count = await this.enqueueFileFunctions(file.filePath);
      functionsEnqueued += count;
    }

    return {
      filesProcessed: analyzableFiles.length,
      functionsEnqueued,
    };
  }
}