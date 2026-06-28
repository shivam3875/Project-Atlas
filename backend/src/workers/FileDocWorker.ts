import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues/queueFactory";
import { FileDocumentationGenerator } from "../generators/documentation/generators/FileDocumentationGenerator";
import { addSubsystemDocJob } from "../queues/queues/subsystem.queue";
import { SubsystemDiscoveryService } from "../services/subsystem/SubsystemDiscoveryService";
import type { FileDocJob } from "../types/jobs";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";

const processFileDocJob = async (job: Job<FileDocJob>): Promise<void> => {
  const { projectId, filePath } = job.data;
  console.log(`[FileDocWorker] Processing: ${filePath}`);

  const generator = new FileDocumentationGenerator(projectId);
  await generator.generateForFile(filePath);

  // Chain: check if all files in this file's subsystem are done
  await triggerSubsystemIfReady(projectId, filePath);

  console.log(`[FileDocWorker] ✓ ${filePath}`);
};


const triggerSubsystemIfReady = async (
  projectId: string,
  completedFilePath: string
): Promise<void> => {
  const discoveryService = new SubsystemDiscoveryService(projectId);
  const subsystems = await discoveryService.discoverAndSave();

  const parentSubsystem = subsystems.find((s) =>
    s.files.includes(completedFilePath)
  );

  if (!parentSubsystem) return;

  // Only count files that actually have content worth documenting
  // Files with no functions/classes/exports/imports were never given a file job

  const documentableFiles: string[] = [];
  for (const filePath of parentSubsystem.files) {
    const analysis = await FileAnalysisRepository.findByFile(projectId, filePath);
    if (
      analysis &&
      (analysis.functions.length > 0 ||
        analysis.classes.length > 0 ||
        analysis.exports.length > 0 || 
        analysis.imports.length > 0)
    ) {
      documentableFiles.push(filePath);
    }
  }

  console.log(
    `[Chain] Subsystem ${parentSubsystem.name}: ${documentableFiles.length} documentable files`
  );

  if (documentableFiles.length === 0) {
    // No documentable files in this subsystem — enqueue subsystem job directly
    await addSubsystemDocJob({
      projectId,
      subsystemName: parentSubsystem.name,
      displayName: parentSubsystem.displayName,
      parentFolder: parentSubsystem.parentFolder,
      filePaths: parentSubsystem.files,
    });
    return;
  }

  // Count only COMPLETED docs among documentable files
  let completedCount = 0;
  for (const filePath of documentableFiles) {
    const doc = await DocumentationRepository.findByReference(
      projectId, "file", filePath
    );
    console.log(`[Chain] File ${filePath} → ${doc?.status ?? "NOT FOUND"}`);
    if (doc && doc.status === "COMPLETED") completedCount++;
  }

  console.log(
    `[Chain] Subsystem ${parentSubsystem.name}: ${completedCount}/${documentableFiles.length} complete`
  );

  if (completedCount === documentableFiles.length) {
    console.log(
      `[FileDocWorker] All files done for subsystem: ${parentSubsystem.name} → enqueuing subsystem job`
    );
    await addSubsystemDocJob({
      projectId,
      subsystemName: parentSubsystem.name,
      displayName: parentSubsystem.displayName,
      parentFolder: parentSubsystem.parentFolder,
      filePaths: parentSubsystem.files,
    });
  }
};



export const createFileDocWorker = (): Worker => {
  const worker = new Worker<FileDocJob>(
    QUEUE_NAMES.FILE_DOC,
    processFileDocJob,
    {
      connection: redisConnection,
      concurrency: 3,
    }
  );

  worker.on("completed", async (job) => {
    console.log(`[FileDocWorker] Completed: ${job.data.filePath}`);

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.files;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      files: {
        completed: current.completed + 1,
        total: current.total+1,
        failed: current.failed,
      },
    });
  });

  worker.on("failed", async (job, err) => {
    console.error(`[FileDocWorker] Failed: ${job?.data.filePath}`, err.message);

    if (!job) return;

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.files;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      files: {
        completed: current.completed,
        total: current.total,
        failed: current.failed + 1,
      },
    });
  });

  worker.on("error", (err) => {
    console.error("[FileDocWorker] Worker error:", err);
  });

  console.log("[FileDocWorker] Started");

  return worker;
};