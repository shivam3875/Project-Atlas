import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues/queueFactory";
import { ModuleDocumentationGenerator } from "../generators/documentation/generators/ModuleDocumentationGenerator";
import { ModuleDiscoveryService } from "../services/module/ModuleDiscoveryService";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import { addRepositoryDocJob } from "../queues/queues/repository.queue";
import type { ModuleDocJob } from "../types/jobs";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";

const processModuleDocJob = async (job: Job<ModuleDocJob>): Promise<void> => {
  const { projectId, moduleName, subsystemNames } = job.data;
  console.log(`[ModuleDocWorker] Processing: ${moduleName}`);

  const generator = new ModuleDocumentationGenerator(projectId);
  await generator.generateForModule(moduleName, subsystemNames);

  // Chain: check if all modules done → trigger all 4 repository docs
  await triggerRepositoryIfReady(projectId);

  console.log(`[ModuleDocWorker] ✓ ${moduleName}`);
};

const triggerRepositoryIfReady = async (projectId: string): Promise<void> => {
  const discoveryService = new ModuleDiscoveryService(projectId);
  const moduleMap = await discoveryService.discoverFromSubsystems();
  const moduleNames = Array.from(moduleMap.keys());

  // Count completed module docs
  let completedCount = 0;
  for (const moduleName of moduleNames) {
    const doc = await DocumentationRepository.findByReference(
      projectId, "module", `module:${moduleName}`
    );
    if (doc && doc.status === "COMPLETED") completedCount++;
  }

  // All modules done → enqueue all 4 repository doc jobs
  if (completedCount === moduleNames.length) {
    console.log(
      "[ModuleDocWorker] All modules done → enqueuing repository jobs"
    );

    const docTypes = [
      "readme", "architecture", "api", "developer-guide",
    ] as const;

    for (const docType of docTypes) {
      await addRepositoryDocJob({ projectId, docType });
    }
  }
};


export const createModuleDocWorker = (): Worker => {
  const worker = new Worker<ModuleDocJob>(
    QUEUE_NAMES.MODULE_DOC,
    processModuleDocJob,
    {
      connection: redisConnection,
      concurrency: 2,
    }
  );

  worker.on("completed", async (job) => {
    console.log(`[ModuleDocWorker] Completed: ${job.data.moduleName}`);

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.modules;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      modules: {
        completed: current.completed + 1,
        total: current.total+1,
        failed: current.failed,
      },
    });
  });

  worker.on("failed", async (job, err) => {
    console.error(
      `[ModuleDocWorker] Failed: ${job?.data.moduleName}`,
      err.message
    );

    if (!job) return;

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.modules;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      modules: {
        completed: current.completed,
        total: current.total,
        failed: current.failed + 1,
      },
    });
  });

  worker.on("error", (err) => {
    console.error("[ModuleDocWorker] Worker error:", err);
  });

  console.log("[ModuleDocWorker] Started");

  return worker;
};