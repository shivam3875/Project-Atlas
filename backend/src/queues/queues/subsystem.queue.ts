import { getQueue, QUEUE_NAMES } from "../queueFactory";
import type { SubsystemDocJob } from "../../types/jobs";

export const subsystemDocQueue = () => getQueue(QUEUE_NAMES.SUBSYSTEM_DOC);

export const addSubsystemDocJob = async (job: SubsystemDocJob): Promise<void> => {
  await subsystemDocQueue().add(
    `subsystem-doc:${job.projectId}:${job.subsystemName}`,
    job
  );
};