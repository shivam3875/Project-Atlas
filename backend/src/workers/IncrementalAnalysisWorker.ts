import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues/queueFactory";
import { IncrementalAnalysisService } from "../git/services/IncrementalAnalysisService";
import type { IncrementalAnalysisJob } from "../git/models/GitModels";

const processIncrementalJob = async (
  job: Job<IncrementalAnalysisJob>
): Promise<void> => {
  const { projectId, commitSha, changedFiles } = job.data;

  console.log(
    `[IncrementalWorker] Processing commit ${commitSha} for project ${projectId} — ` +
    `added: ${changedFiles.added.length}, modified: ${changedFiles.modified.length}, removed: ${changedFiles.removed.length}`
  );

  await IncrementalAnalysisService.run(job.data);
};

export const createIncrementalWorker = (): Worker => {
  const worker = new Worker<IncrementalAnalysisJob>(
    QUEUE_NAMES.INCREMENTAL_ANALYSIS,
    processIncrementalJob,
    {
      connection: redisConnection,
      concurrency: 1, // only one incremental run per project at a time — prevents race conditions
    }
  );

  worker.on("completed", (job) => {
    console.log(
      `[IncrementalWorker] Completed: commit ${job.data.commitSha} for project ${job.data.projectId}`
    );
  });

  worker.on("failed", (job, err) => {
    console.error(
      `[IncrementalWorker] Failed: commit ${job?.data.commitSha}`,
      err.message
    );
  });

  console.log("[IncrementalWorker] Started (concurrency: 1)");
  return worker;
};