import { ArchitectureChangeDetectionService } from "./ArchitectureChangeDetectionService";
import { ArchitectureChangeSummaryService } from "./ArchitectureChangeSummaryService";
import type { ArchitectureChangeset } from "./models/ArchitectureChange";

export class ArchitectureChangeOrchestrator {
  static async detectAndSummarize(
    projectId: string,
    fromCommit?: string,
    toCommit?: string
  ): Promise<{ changeset: ArchitectureChangeset; summary: string }> {
    // Step 1: pure graph comparison — zero AI
    const changeset =
      fromCommit && toCommit
        ? await ArchitectureChangeDetectionService.detect(projectId, fromCommit, toCommit)
        : await ArchitectureChangeDetectionService.detectLatest(projectId);

    if (!changeset) {
      throw new Error("Need at least 2 snapshots to compare");
    }

    // Step 2: one AI call to summarize the diff
    const summaryService = new ArchitectureChangeSummaryService();
    const aiSummary = await summaryService.summarize(changeset);

    // Step 3: persist
    await summaryService.saveChangeset(projectId, changeset, aiSummary);

    return { changeset, summary: aiSummary };
  }
}