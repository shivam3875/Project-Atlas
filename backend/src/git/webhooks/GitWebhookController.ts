
// import { Request, Response } from "express";
// import { GitHubProvider } from "../providers/GitHubProvider";
// import { LinkedRepositoryRepository } from "../../repositories/LinkedRepositoryRepository";

// const provider = new GitHubProvider();

// export const handleGitHubWebhook = async (
//   req: Request,
//   res: Response
// ): Promise<void> => {
//   const signature = req.headers["x-hub-signature-256"] as string;
//   const event = req.headers["x-github-event"] as string;
//   const rawBody = (req as any).rawBody as string;

//   // Step 1: verify signature using the global webhook secret
//   if (!provider.verifyWebhookSignature(rawBody, signature)) {
//     res.status(401).json({ error: "Invalid webhook signature" });
//     return;
//   }

//   // Step 2: parse just enough to identify the repository
//   const repoUrl: string = req.body?.repository?.clone_url ?? "";
//   if (!repoUrl) {
//     res.status(400).json({ error: "Missing repository URL in payload" });
//     return;
//   }

//   // Step 3: verify this repository is linked to a project we know about
//   const linked = await LinkedRepositoryRepository.findByRepoUrl(repoUrl);
//   if (!linked) {
//     res.status(200).json({ message: "Repository not linked to any project — ignoring" });
//     return;
//   }

//   // Step 4: verify branch — only process pushes to the default branch
//   const pushedBranch = req.body?.ref?.replace("refs/heads/", "") ?? "";
//   if (pushedBranch && pushedBranch !== linked.defaultBranch) {
//     res.status(200).json({
//       message: `Branch "${pushedBranch}" ignored — tracking "${linked.defaultBranch}" only`,
//     });
//     return;
//   }

//   // Step 5: all checks passed — acknowledge immediately
//   res.status(200).json({ message: "Webhook verified", event, repository: linked.repository });

//   // Step 6: actual processing happens here (Step 13.4 feeds into this)
//   setImmediate(async () => {
//     try {
//       if (event === "push") {
//         const { added, modified, removed } = GitChangeDetectorService.extract(req.body);
//         console.log(`[Git] Push on ${linked.repository} — added: ${added.length}, modified: ${modified.length}, removed: ${removed.length}`);
//         // IncrementalAnalysisService.run() will be wired here in Step 13.5
//       }
//     } catch (err) {
//       console.error("[Git] Post-webhook processing error:", (err as Error).message);
//     }
//   });
// };







import { Request, Response } from "express";
import { GitHubProvider } from "../providers/GitHubProvider";
import { GitRepositoryService } from "../services/GitRepositoryService";
import { GitChangeDetectorService } from "../services/GitChangeDetector";
import { LinkedRepositoryRepository } from "../../repositories/LinkedRepositoryRepository";
import { addPRAnalysisJob } from "../../queues/queues/pr.queue";

const provider = new GitHubProvider();
const repositoryService = new GitRepositoryService(provider);

export const handleGitHubWebhook = async (
  req: Request,
  res: Response
): Promise<void> => {
  const signature = req.headers["x-hub-signature-256"] as string;
  const event = req.headers["x-github-event"] as string;
  const rawBody = (req as any).rawBody as string;

  // Step 1: verify signature
  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    res.status(401).json({ error: "Invalid webhook signature" });
    return;
  }

  // Step 2: extract repo URL from payload
  const repoUrl: string = req.body?.repository?.clone_url ?? "";
  if (!repoUrl) {
    res.status(400).json({ error: "Missing repository URL in payload" });
    return;
  }

  // Step 3: verify this repo is linked to a known project
  const linked = await LinkedRepositoryRepository.findByRepoUrl(repoUrl);
  if (!linked) {
    res.status(200).json({
      message: "Repository not linked to any project — ignoring",
    });
    return;
  }

  // Step 4: for push events — verify branch matches default
  if (event === "push") {
    const pushedBranch =
      req.body?.ref?.replace("refs/heads/", "") ?? "";

    if (pushedBranch && pushedBranch !== linked.defaultBranch) {
      res.status(200).json({
        message: `Branch "${pushedBranch}" ignored — tracking "${linked.defaultBranch}" only`,
      });
      return;
    }
  }

  // Step 5: respond immediately — GitHub requires response within 10s
  res.status(200).json({
    message: "Webhook verified",
    event,
    repository: linked.repository,
  });

  // Step 6: background processing
  setImmediate(async () => {
    try {
      if (event === "push") {
        const changedFiles = GitChangeDetectorService.extract(req.body);
        const commitSha: string = req.body?.after ?? "";
        const branch: string =
          req.body?.ref?.replace("refs/heads/", "") ?? "";

        const commits = (req.body?.commits ?? []).map((c: any) => ({
          sha: c.id,
          message: c.message,
          author: c.author?.name ?? "unknown",
          timestamp: new Date(c.timestamp),
        }));

        const result = await repositoryService.handlePush({
          repositoryUrl: repoUrl,
          branch,
          commitSha,
          previousSha: req.body?.before ?? "",
          commits,
          changedFiles: [
            ...changedFiles.added.map((path) => ({ path, status: "added" as const })),
            ...changedFiles.modified.map((path) => ({ path, status: "modified" as const })),
            ...changedFiles.removed.map((path) => ({ path, status: "removed" as const })),
          ],
        });

        console.log(
          `[Webhook] Push processed for ${result.projectName}: ` +
          `${result.analyzedFiles} files, ` +
          `affected features: ${result.affectedFeatures.join(", ") || "none"}`
        );
      }

      if (event === "pull_request") {
        const action: string = req.body?.action ?? "";
        const pr = req.body?.pull_request ?? {};

        if (["opened", "synchronize", "reopened"].includes(action)) {
          await addPRAnalysisJob({
            projectId: linked.projectId.toString(),
            prNumber: pr.number,
            title: pr.title ?? "",
            author: pr.user?.login ?? "unknown",
            sourceBranch: pr.head?.ref ?? "",
            targetBranch: pr.base?.ref ?? "",
            commitSha: pr.head?.sha ?? "",
            repoUrl,
          });

          console.log(
            `[Webhook] PR #${pr.number} queued for project ${linked.repository}`
          );
        }
      }
    } catch (err) {
      console.error(
        "[Webhook] Background processing error:",
        (err as Error).message
      );
    }
  });
};