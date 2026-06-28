import crypto from "crypto";

export interface PushEventFile {
  filename: string;
  status: "added" | "modified" | "removed";
}

export interface ParsedPushEvent {
  repoUrl: string;
  branch: string;
  changedFiles: string[];
  removedFiles: string[];
  commitSha: string;
}

export class GitHubWebhookService {
  // Verify the request actually came from GitHub
  static verifySignature(
    payload: string,
    signature: string | undefined
  ): boolean {

    if (process.env.NODE_ENV === "development") return true; // bypass in dev

    if (!signature) return false;

    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    if (!secret) {
      console.warn("[Webhook] GITHUB_WEBHOOK_SECRET not set");
      return false;
    }

    const hmac = crypto.createHmac("sha256", secret);
    const digest = `sha256=${hmac.update(payload).digest("hex")}`;

    // Constant-time comparison to prevent timing attacks
    return crypto.timingSafeEqual(
      Buffer.from(digest),
      Buffer.from(signature)
    );
  }

  static parsePushEvent(body: any): ParsedPushEvent {
    const changedFiles: string[] = [];
    const removedFiles: string[] = [];

    // Aggregate all changed files across all commits in this push
    const commits = body.commits ?? [];
    for (const commit of commits) {
      changedFiles.push(...(commit.added ?? []));
      changedFiles.push(...(commit.modified ?? []));
      removedFiles.push(...(commit.removed ?? []));
    }

    return {
      repoUrl: body.repository?.clone_url ?? "",
      branch: body.ref?.replace("refs/heads/", "") ?? "",
      changedFiles: [...new Set(changedFiles)], // dedup
      removedFiles: [...new Set(removedFiles)],
      commitSha: body.after ?? "",
    };
  }
}