import { getQueue, QUEUE_NAMES } from "../queueFactory";
import type { IncrementalAnalysisJob } from "../../git/models/GitModels";

export const incrementalQueue = () => getQueue(QUEUE_NAMES.INCREMENTAL_ANALYSIS);

export const addIncrementalJob = async (
  job: IncrementalAnalysisJob
): Promise<void> => {
  await incrementalQueue().add(
    `incremental:${job.projectId}:${job.commitSha}`,
    job,
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    }
  );
};