import { getQueue, QUEUE_NAMES } from "../queueFactory";
import type { FunctionDocJob } from "../../types/jobs";

export const functionDocQueue = () => getQueue(QUEUE_NAMES.FUNCTION_DOC);

export const addFunctionDocJob = async (job: FunctionDocJob): Promise<void> => {
  await functionDocQueue().add(
    `fn-doc:${job.projectId}:${job.filePath}:${job.functionName}`,
    job
  );
};