import { createAIProvider } from "../providers/ai/AIProviderFactory";
import type { ImpactResult } from "./models/ImpactResult";
import type { AIProvider } from "../providers/ai/AIProvider";

export interface ImpactSummary {
  impact: ImpactResult;
  summary: string;
}

export class ImpactSummaryService {
  private aiProvider: AIProvider;

  constructor(aiProvider?: AIProvider) {
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async summarize(result: ImpactResult): Promise<ImpactSummary> {
    if (result.totalAffected === 0) {
      return {
        impact: result,
        summary: `No downstream dependencies found for \`${result.changedEntityId}\`. This change is likely isolated.`,
      };
    }

    const prompt = `
You are a senior software engineer explaining the impact of a code change.

CHANGED ENTITY: ${result.changedEntityId} (${result.changedEntityType})

GRAPH TRAVERSAL RESULTS (BFS, depth ${result.traversalDepth}):

AFFECTED FILES (${result.affectedFiles.length}):
${result.affectedFiles.slice(0, 10).map((f) => `- ${f}`).join("\n") || "- none"}

AFFECTED FEATURES (${result.affectedFeatures.length}):
${result.affectedFeatures.map((f) => `- ${f.featureName}`).join("\n") || "- none"}

AFFECTED ROUTES (${result.affectedRoutes.length}):
${result.affectedRoutes.map((r) => `- ${r.method} ${r.path}`).join("\n") || "- none"}

Write 2-3 sentences explaining what this change is likely to impact and why, based strictly on the traversal results above.
Be specific — name the actual features and routes listed. Do not invent impacts not present in the data.
`.trim();

    const summary = await this.aiProvider.generate(prompt);

    return { impact: result, summary };
  }
}