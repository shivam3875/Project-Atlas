import { getQueue, QUEUE_NAMES } from "../queueFactory";
import type { FileDocJob } from "../../types/jobs";

export const fileDocQueue = () => getQueue(QUEUE_NAMES.FILE_DOC);

export const addFileDocJob = async (job: FileDocJob): Promise<void> => {
  await fileDocQueue().add(
    `file-doc:${job.projectId}:${job.filePath}`,
    job
  );
};