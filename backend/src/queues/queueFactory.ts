import { Queue } from "bullmq";
import { redisConnection } from "./connection";

export const QUEUE_NAMES = {
  FUNCTION_DOC: "function-doc",
  FILE_DOC: "file-doc",
  SUBSYSTEM_DOC: "subsystem-doc",
  MODULE_DOC: "module-doc",
  REPOSITORY_DOC: "repository-doc",
  INCREMENTAL_ANALYSIS: "incremental-analysis",
  PR_ANALYSIS: "pr-analysis",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

const queues = new Map<string, Queue>();

export const getQueue = (name: QueueName): Queue => {
  if (!queues.has(name)) {
    queues.set(
      name,
      new Queue(name, {
        connection: redisConnection,
        defaultJobOptions: {
          attempts: 5,
          backoff: {
            type: "exponential",
            delay: 5000,
          },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 50 },
        },
      })
    );
  }
  return queues.get(name)!;
};