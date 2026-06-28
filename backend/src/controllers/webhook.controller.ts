import { Request, Response } from "express";
import Project from "../models/Project";
import { GitHubWebhookService } from "../services/webhook/GitHubWebhookService";
import { IncrementalRegenerationService } from "../services/regeneration/IncrementalRegenerationService";
import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";

const ANALYZABLE_EXTENSIONS = ["ts", "tsx", "js", "jsx"];

const isAnalyzable = (filePath: string): boolean => {
  const ext = filePath.split(".").pop() ?? "";
  return ANALYZABLE_EXTENSIONS.includes(ext);
};

export const handleGitHubWebhook = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const signature = req.headers["x-hub-signature-256"] as string;
    const event = req.headers["x-github-event"] as string;

    // Step 1: verify signature
    const rawBody = (req as any).rawBody as string;
    if (!GitHubWebhookService.verifySignature(rawBody, signature)) {
      res.status(401).json({ error: "Invalid webhook signature" });
      return;
    }

    // Step 2: only handle push events
    if (event !== "push") {
      res.status(200).json({ message: `Event "${event}" ignored` });
      return;
    }

    // Step 3: parse the push event
    const parsed = GitHubWebhookService.parsePushEvent(req.body);
    console.log(`[Webhook] Push to ${parsed.branch} — ${parsed.changedFiles.length} files changed`);

    // Step 4: find the project by repo URL
    const project = await Project.findOne({
      repoUrl: {
        $in: [
          parsed.repoUrl,
          parsed.repoUrl.replace(".git", ""),
          parsed.repoUrl + ".git",
        ],
      },
    });

    if (!project) {
      console.log(`[Webhook] No project found for repo: ${parsed.repoUrl}`);
      res.status(200).json({ message: "No matching project found" });
      return;
    }

    // Step 5: filter to only analyzable files that have been analyzed
    const analyzableChanged = parsed.changedFiles.filter(isAnalyzable);

    if (analyzableChanged.length === 0) {
      res.status(200).json({
        message: "No analyzable files changed",
        allChangedFiles: parsed.changedFiles,
      });
      return;
    }

    // Step 6: verify each changed file exists in our analysis
    const service = new IncrementalRegenerationService(
      project._id.toString()
    );

    const results: {
      filePath: string;
      status: "queued" | "skipped";
      jobsEnqueued?: number;
      reason?: string;
    }[] = [];

    // Respond immediately — don't make GitHub wait for regeneration
    res.status(200).json({
      message: "Webhook received — processing",
      project: project.name,
      branch: parsed.branch,
      commitSha: parsed.commitSha,
      filesToProcess: analyzableChanged,
    });

    // Process in background after responding
    setImmediate(async () => {
      for (const filePath of analyzableChanged) {
        // Check if this file has been analyzed before
        const fileAnalysis = await FileAnalysisRepository.findByFile(
          project._id.toString(),
          filePath
        );

        if (!fileAnalysis) {
          console.log(`[Webhook] Skipping ${filePath} — not in analysis`);
          continue;
        }

        try {
          const summary = await service.regenerateForFile(filePath);
          console.log(
            `[Webhook] ✓ Queued regeneration for ${filePath} — ${summary.jobsEnqueued} jobs`
          );
        } catch (err) {
          console.error(
            `[Webhook] ✗ Failed to queue ${filePath}:`,
            (err as Error).message
          );
        }
      }

      console.log(`[Webhook] Done processing push event for ${project.name}`);
    });
  } catch (err) {
    console.error("[Webhook] Error:", err);
    // Only send response if not already sent
    if (!res.headersSent) {
      res.status(500).json({ error: "Webhook processing failed" });
    }
  }
};