import { getQueue, QUEUE_NAMES } from "../queueFactory";
import type { ModuleDocJob } from "../../types/jobs";

export const moduleDocQueue = () => getQueue(QUEUE_NAMES.MODULE_DOC);

export const addModuleDocJob = async (job: ModuleDocJob): Promise<void> => {
  await moduleDocQueue().add(
    `module-doc:${job.projectId}:${job.moduleName}`,
    job
  );
};