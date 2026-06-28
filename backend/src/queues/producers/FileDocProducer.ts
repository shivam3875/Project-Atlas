import { addFileDocJob } from "../queues/file.queue";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";

export class FileDocProducer {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async enqueueIndependentFiles(): Promise<number> {
    try {
      const ANALYZABLE_EXTENSIONS = ["ts", "tsx", "js", "jsx"];

      const files = await FileAnalysisRepository.findByProject(this.projectId);

      const analyzableFiles = files.filter((f) => {
        const ext = f.filePath.split(".").pop() ?? "";
        return ANALYZABLE_EXTENSIONS.includes(ext);
      });

      let filesEnqueued = 0;

      for (const file of analyzableFiles) {
        const hasFunctions =
          file.functions.length > 0 ||
          file.classes.some((cls) => cls.methods.length > 0);

        // Skip files that already have function jobs
        if (hasFunctions) continue;

        // Skip completely empty files
        if (
          file.classes.length === 0 &&
          file.exports.length === 0 &&
          file.imports.length === 0
        )
          continue;

        await addFileDocJob({
          projectId: this.projectId,
          filePath: file.filePath,
        });

        filesEnqueued++;
      }

      return filesEnqueued;
    } catch (err) {
      console.error("[FileDocProducer] Failed to enqueue independent files");
      console.error(err);
      throw err;
    }
  }
}