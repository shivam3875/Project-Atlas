import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues/queueFactory";
import { RepositoryDocumentationGenerator } from "../generators/documentation/generators/RepositoryDocumentationGenerator";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";
import type { RepositoryDocJob } from "../types/jobs";
import { DocumentationRepository } from "../repositories/DocumentationRepository";

const processRepositoryDocJob = async (
  job: Job<RepositoryDocJob>
): Promise<void> => {
  const { projectId, docType } = job.data;
  console.log(`[RepositoryDocWorker] Processing: ${docType}`);

  const generator = new RepositoryDocumentationGenerator(projectId);
  await generator.generateDoc(docType);

  // Check if all 4 repo docs are done → mark generation job COMPLETED
  await checkIfFullyComplete(projectId);

  console.log(`[RepositoryDocWorker] ✓ ${docType}`);
};

const checkIfFullyComplete = async (projectId: string): Promise<void> => {


//   const { DocumentationRepository } = await import(
//     "../repositories/DocumentationRepository"
//   );

  const docTypes = ["readme", "architecture", "api", "developer-guide"];
  let completedCount = 0;

  for (const docType of docTypes) {
    const doc = await DocumentationRepository.findByReference(
      projectId, "repository", `repository:${docType}`
    );
    if (doc && doc.status === "COMPLETED") completedCount++;
  }

  if (completedCount === docTypes.length) {
    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (genJob) {
      await GenerationJobRepository.updateStatus(
        genJob._id.toString(), "COMPLETED"
      );
      console.log(
        `[RepositoryDocWorker] ✓ Full pipeline complete for project: ${projectId}`
      );
    }
  }
};



export const createRepositoryDocWorker = (): Worker => {
  const worker = new Worker<RepositoryDocJob>(
    QUEUE_NAMES.REPOSITORY_DOC,
    processRepositoryDocJob,
    {
      connection: redisConnection,
      concurrency: 2,
    }
  );

  worker.on("completed", async (job) => {
    console.log(`[RepositoryDocWorker] Completed: ${job.data.docType}`);

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.repository;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      repository: {
        completed: current.completed + 1,
        total: current.total+1,
        failed: current.failed,
      },
    });
  });

  worker.on("failed", async (job, err) => {
    console.error(
      `[RepositoryDocWorker] Failed: ${job?.data.docType}`,
      err.message
    );

    if (!job) return;

    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.repository;

    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
      repository: {
        completed: current.completed,
        total: current.total,
        failed: current.failed + 1,
      },
    });
  });

  worker.on("error", (err) => {
    console.error("[RepositoryDocWorker] Worker error:", err);
  });

  console.log("[RepositoryDocWorker] Started");

  return worker;
};