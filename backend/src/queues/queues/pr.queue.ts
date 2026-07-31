import { getQueue, QUEUE_NAMES } from "../queueFactory";

export interface PRAnalysisJob {
  projectId: string;
  prNumber: number;
  title: string;
  author: string;
  sourceBranch: string;
  targetBranch: string;
  commitSha: string;
  repoUrl: string;
}

// Add to QUEUE_NAMES in queueFactory.ts:
// PR_ANALYSIS: "pr-analysis"

export const prAnalysisQueue = () => getQueue("pr-analysis" as any);

export const addPRAnalysisJob = async (job: PRAnalysisJob): Promise<void> => {
  await prAnalysisQueue().add(
    `pr:${job.projectId}:${job.prNumber}`,
    job,
    { attempts: 3, backoff: { type: "exponential", delay: 5000 } }
  );
};