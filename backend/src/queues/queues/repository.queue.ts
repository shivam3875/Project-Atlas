import { getQueue, QUEUE_NAMES } from "../queueFactory";
import type { RepositoryDocJob } from "../../types/jobs";

export const repositoryDocQueue = () => getQueue(QUEUE_NAMES.REPOSITORY_DOC);

export const addRepositoryDocJob = async (
  job: RepositoryDocJob
): Promise<void> => {
  await repositoryDocQueue().add(
    `repo-doc:${job.projectId}:${job.docType}`,
    job
  );
};