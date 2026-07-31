import crypto from "crypto";
import type { GitProvider } from "./GitProvider";
import type {
  GitChangedFile,
  GitFileContent,
  GitPushEvent,
  GitPullRequestEvent,
  GitCommit,
} from "../models/GitModels";

export class GitHubProvider implements GitProvider {
  private token: string;
  private webhookSecret: string;

  constructor() {
    this.token = process.env.GITHUB_TOKEN ?? "";
    this.webhookSecret = process.env.GITHUB_WEBHOOK_SECRET ?? "";
  }

  private get headers() {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    };
  }

  private extractOwnerRepo(repoUrl: string): { owner: string; repo: string } {
    const cleaned = repoUrl.replace(/\.git$/, "").replace(/\/$/, "");
    const parts = cleaned.split("/");
    return { owner: parts[parts.length - 2], repo: parts[parts.length - 1] };
  }

  async getChangedFiles(
    repoUrl: string,
    fromSha: string,
    toSha: string
  ): Promise<GitChangedFile[]> {
    const { owner, repo } = this.extractOwnerRepo(repoUrl);
    const url = `https://api.github.com/repos/${owner}/${repo}/compare/${fromSha}...${toSha}`;

    const response = await fetch(url, { headers: this.headers });
    if (!response.ok) {
      throw new Error(`GitHub compare failed: ${response.statusText}`);
    }

    const data = await response.json();

    return (data.files ?? []).map((f: any): GitChangedFile => ({
      path: f.filename,
      status: f.status === "renamed" ? "renamed" : f.status,
      previousPath: f.previous_filename,
    }));
  }

  async getFileContent(
    repoUrl: string,
    filePath: string,
    commitSha: string
  ): Promise<GitFileContent | null> {
    const { owner, repo } = this.extractOwnerRepo(repoUrl);
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${commitSha}`;

    const response = await fetch(url, { headers: this.headers });
    if (!response.ok) return null;

    const data = await response.json();
    const content = Buffer.from(data.content, "base64").toString("utf-8");

    return { path: filePath, content, sha: data.sha };
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!this.webhookSecret || !signature) return false;

    const hmac = crypto.createHmac("sha256", this.webhookSecret);
    const digest = `sha256=${hmac.update(payload).digest("hex")}`;

    return crypto.timingSafeEqual(
      Buffer.from(digest),
      Buffer.from(signature)
    );
  }

  parsePushEvent(rawBody: Record<string, any>): GitPushEvent {
    const commits: GitCommit[] = (rawBody.commits ?? []).map((c: any) => ({
      sha: c.id,
      message: c.message,
      author: c.author?.name ?? "unknown",
      timestamp: new Date(c.timestamp),
    }));

    // Aggregate all changed files across all commits in this push
    const changedMap = new Map<string, GitChangedFile>();
    for (const commit of rawBody.commits ?? []) {
      for (const path of commit.added ?? []) {
        changedMap.set(path, { path, status: "added" });
      }
      for (const path of commit.modified ?? []) {
        changedMap.set(path, { path, status: "modified" });
      }
      for (const path of commit.removed ?? []) {
        changedMap.set(path, { path, status: "removed" });
      }
    }

    return {
      repositoryUrl: rawBody.repository?.clone_url ?? "",
      branch: rawBody.ref?.replace("refs/heads/", "") ?? "",
      commitSha: rawBody.after ?? "",
      previousSha: rawBody.before ?? "",
      commits,
      changedFiles: Array.from(changedMap.values()),
    };
  }

  parsePullRequestEvent(rawBody: Record<string, any>): GitPullRequestEvent {
    const pr = rawBody.pull_request ?? {};

    const changedFiles: GitChangedFile[] = []; // populated via API call in service layer

    const commits: GitCommit[] = [{
      sha: pr.head?.sha ?? "",
      message: `PR #${pr.number}: ${pr.title}`,
      author: pr.user?.login ?? "unknown",
      timestamp: new Date(pr.updated_at),
    }];

    return {
      repositoryUrl: rawBody.repository?.clone_url ?? "",
      prNumber: pr.number,
      title: pr.title ?? "",
      description: pr.body ?? "",
      sourceBranch: pr.head?.ref ?? "",
      targetBranch: pr.base?.ref ?? "",
      changedFiles,
      commits,
      action: rawBody.action,
    };
  }
}