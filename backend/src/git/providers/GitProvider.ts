import type { GitChangedFile, GitFileContent } from "../models/GitModels";

export interface GitProvider {
  // List files changed between two commits
  getChangedFiles(
    repoUrl: string,
    fromSha: string,
    toSha: string
  ): Promise<GitChangedFile[]>;

  // Fetch raw content of a file at a specific commit
  getFileContent(
    repoUrl: string,
    filePath: string,
    commitSha: string
  ): Promise<GitFileContent | null>;

  // Verify webhook payload authenticity
  verifyWebhookSignature(payload: string, signature: string): boolean;

  // Parse raw webhook body into a normalized push event
  parsePushEvent(rawBody: Record<string, any>): import("../models/GitModels").GitPushEvent;

  // Parse raw webhook body into a normalized PR event
  parsePullRequestEvent(
    rawBody: Record<string, any>
  ): import("../models/GitModels").GitPullRequestEvent;
}