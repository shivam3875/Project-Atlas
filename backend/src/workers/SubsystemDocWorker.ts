import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues/queueFactory";
import { SubsystemDocumentationGenerator } from "../generators/documentation/generators/SubsystemDocumentationGenerator";
import { ModuleDiscoveryService } from "../services/module/ModuleDiscoveryService";
import { SubsystemRepository } from "../repositories/SubsystemRepository";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import { addModuleDocJob } from "../queues/queues/module.queue";
import type { SubsystemDocJob } from "../types/jobs";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";

const processSubsystemDocJob = async (
  job: Job<SubsystemDocJob>
): Promise<void> => {
  const { projectId, subsystemName, displayName, parentFolder, filePaths } =
    job.data;

  console.log(`[SubsystemDocWorker] Processing: ${displayName}`);

  const generator = new SubsystemDocumentationGenerator(projectId);
  await generator.generateForSubsystem(
    subsystemName, displayName, parentFolder, filePaths
  );

  // Chain: check if all subsystems in this module are done
  await triggerModuleIfReady(projectId, subsystemName);

  console.log(`[SubsystemDocWorker] ✓ ${displayName}`);
};

const triggerModuleIfReady = async (
  projectId: string,
  completedSubsystemName: string
): Promise<void> => {
  const discoveryService = new ModuleDiscoveryService(projectId);
  const moduleMap = await discoveryService.discoverFromSubsystems();

  // Find which module this subsystem belongs to
  for (const [moduleName, subsystemNames] of moduleMap.entries()) {
    if (!subsystemNames.includes(completedSubsystemName)) continue;

    // Count completed subsystem docs for this module
    let completedCount = 0;
    for (const subsystemName of subsystemNames) {
      const doc = await DocumentationRepository.findByReference(
        projectId, "module", subsystemName
      );
      if (doc && doc.status === "COMPLETED") completedCount++;
    }

    // All subsystems in module done → enqueue module job
    if (completedCount === subsystemNames.length) {
      console.log(
        `[SubsystemDocWorker] All subsystems done for module: ${moduleName} → enqueuing module job`
      );
      await addModuleDocJob({
        projectId,
        moduleName,
        subsystemNames,
      });
    }
  }
};


export const createSubsystemDocWorker = (): Worker => {
  const worker = new Worker<SubsystemDocJob>(
    QUEUE_NAMES.SUBSYSTEM_DOC,
    processSubsystemDocJob,
    {
      connection: redisConnection,
      concurrency: 2,
    }
  );

  worker.on("completed", async (job) => {
    console.log(`[SubsystemDocWorker] Completed: ${job.data.displayName}`);

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.subsystems;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      subsystems: {
        completed: current.completed + 1,
        total: current.total+1,
        failed: current.failed,
      },
    });
  });

  worker.on("failed", async (job, err) => {
    console.error(
      `[SubsystemDocWorker] Failed: ${job?.data.displayName}`,
      err.message
    );

    if (!job) return;

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.subsystems;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      subsystems: {
        completed: current.completed,
        total: current.total,
        failed: current.failed + 1,
      },
    });
  });

  worker.on("error", (err) => {
    console.error("[SubsystemDocWorker] Worker error:", err);
  });

  console.log("[SubsystemDocWorker] Started");

  return worker;
};