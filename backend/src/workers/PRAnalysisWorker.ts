import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { GitHubProvider } from "../git/providers/GitHubProvider";
import { PRKnowledgeService } from "../git/services/PRKnowledgeService";
import { PullRequestSummaryGenerator } from "../git/services/PullRequestSummaryGenerator";
import type { PRAnalysisJob } from "../queues/queues/pr.queue";

const processPRJob = async (job: Job<PRAnalysisJob>): Promise<void> => {
  const {
    projectId, prNumber, title, author,
    sourceBranch, targetBranch, commitSha, repoUrl,
  } = job.data;

  console.log(`[PRWorker] Processing PR #${prNumber}: ${title}`);

  // Step 1: fetch changed files from GitHub API (webhook payload doesn't
  // include file list for PRs — need a separate API call)
  const provider = new GitHubProvider();
  const changedFiles = await provider.getChangedFiles(repoUrl, "HEAD~1", commitSha);

  const grouped = {
    added: changedFiles.filter((f) => f.status === "added").map((f) => f.path),
    modified: changedFiles.filter((f) => f.status === "modified").map((f) => f.path),
    removed: changedFiles.filter((f) => f.status === "removed").map((f) => f.path),
  };

  // Step 2: build PR-scoped impact (no main knowledge mutation)
  const impact = await PRKnowledgeService.buildPRImpact(projectId, grouped);

  // Step 3: generate summary — one AI call
  const generator = new PullRequestSummaryGenerator();
  const summary = await generator.generate(
    projectId, prNumber, title, author,
    sourceBranch, targetBranch, impact
  );

  console.log(
    `[PRWorker] Summary generated for PR #${prNumber} — risk: ${summary.impact.riskLevel}`
  );
};

export const createPRAnalysisWorker = (): Worker => {
  const worker = new Worker<PRAnalysisJob>(
    "pr-analysis",
    processPRJob,
    { connection: redisConnection, concurrency: 3 }
  );

  worker.on("completed", (job) =>
    console.log(`[PRWorker] Completed PR #${job.data.prNumber}`)
  );

  worker.on("failed", (job, err) =>
    console.error(`[PRWorker] Failed PR #${job?.data.prNumber}:`, err.message)
  );

  console.log("[PRWorker] Started");
  return worker;
};