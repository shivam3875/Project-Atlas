import { createAIProvider } from "../providers/ai/AIProviderFactory";
import ArchitectureChangeModel from "../models/ArchitectureChange";
import { Types } from "mongoose";
import type { AIProvider } from "../providers/ai/AIProvider";
import type { ArchitectureChangeset } from "./models/ArchitectureChange";

export class ArchitectureChangeSummaryService {
  private aiProvider: AIProvider;

  constructor(aiProvider?: AIProvider) {
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async summarize(changeset: ArchitectureChangeset): Promise<string> {
    if (changeset.summary.totalChanges === 0) {
      return "No architectural changes detected between these versions.";
    }

    const prompt = this.buildPrompt(changeset);
    return this.aiProvider.generate(prompt);
  }

  private buildPrompt(c: ArchitectureChangeset): string {
    const added = (items: { name: string }[]) =>
      items.filter((i: any) => i.operation === "added");
    const removed = (items: { name: string }[]) =>
      items.filter((i: any) => i.operation === "removed");

    return `
You are a senior software architect writing a release note summary for a development team.

ARCHITECTURE CHANGES from v${c.fromVersion} to v${c.toVersion}:

FEATURES:
- Added: ${added(c.features).map((f) => f.name).join(", ") || "none"}
- Removed: ${removed(c.features).map((f) => f.name).join(", ") || "none"}

API ROUTES:
- Added: ${added(c.routes).map((r) => r.name).join(", ") || "none"}
- Removed: ${removed(c.routes).map((r) => r.name).join(", ") || "none"}

SERVICES:
- Added: ${added(c.services).map((s) => s.name).join(", ") || "none"}
- Removed: ${removed(c.services).map((s) => s.name).join(", ") || "none"}

DATABASE COLLECTIONS:
- Added: ${added(c.collections).map((col) => col.name).join(", ") || "none"}
- Removed: ${removed(c.collections).map((col) => col.name).join(", ") || "none"}

DEPENDENCY CHANGES (${c.dependencies.length}):
${c.dependencies.slice(0, 10).map((d) =>
  `- ${d.operation}: ${d.source} ${d.relationshipType ?? "→"} ${d.target}`
).join("\n") || "- none"}

BREAKING CHANGES: ${c.summary.isBreaking ? `YES — ${c.summary.breakingChanges} breaking change(s)` : "None"}

Write 3-5 sentences summarizing what changed architecturally in this release.
Focus on the business impact, not technical implementation.
Mention specific feature/route names from the data above.
If there are breaking changes, highlight them clearly.
Do not use bullet points — write flowing paragraphs.
`.trim();
  }

  async saveChangeset(
    projectId: string,
    changeset: ArchitectureChangeset,
    aiSummary: string
  ): Promise<void> {
    await ArchitectureChangeModel.findOneAndUpdate(
      {
        projectId,
        fromVersion: changeset.fromVersion,
        toVersion: changeset.toVersion,
      },
      {
        ...changeset,
        projectId,
        aiSummary,
      },
      { upsert: true }
    );
  }
}