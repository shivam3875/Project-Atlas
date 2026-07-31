import { createAIProvider } from "../../providers/ai/AIProviderFactory";
import PRSummaryModel from "../../models/PRSummary";
import type { AIProvider } from "../../providers/ai/AIProvider";
import type { PRImpactResult, PRSummary } from "../models/PRModels";

const RISK_EMOJI: Record<string, string> = {
  low: "🟢",
  medium: "🟡",
  high: "🔴",
};

export class PullRequestSummaryGenerator {
  private aiProvider: AIProvider;

  constructor(aiProvider?: AIProvider) {
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async generate(
    projectId: string,
    prNumber: number,
    title: string,
    author: string,
    sourceBranch: string,
    targetBranch: string,
    impact: PRImpactResult
  ): Promise<PRSummary> {
    const prompt = this.buildPrompt(
      title, author, sourceBranch, targetBranch, impact
    );

    const raw = await this.aiProvider.generate(prompt);
    const ai = this.parseResponse(raw);

    const markdown = this.renderMarkdown(
      title, author, prNumber, sourceBranch, targetBranch, impact, ai
    );

    // Persist
    await PRSummaryModel.findOneAndUpdate(
      { projectId, prNumber },
      {
        projectId,
        prNumber,
        title,
        author,
        sourceBranch,
        targetBranch,
        changedFeatures: impact.changedFeatures,
        changedRoutes: impact.changedRoutes,
        changedCollections: impact.changedCollections,
        affectedFeatures: impact.affectedFeatures,
        riskLevel: impact.riskLevel,
        markdown,
        generatedAt: new Date(),
      },
      { upsert: true }
    );

    return {
      projectId,
      prNumber,
      title,
      author,
      sourceBranch,
      targetBranch,
      impact,
      markdown,
      generatedAt: new Date(),
    };
  }

  private buildPrompt(
    title: string,
    author: string,
    sourceBranch: string,
    targetBranch: string,
    impact: PRImpactResult
  ): string {
    return `
You are a senior software engineer summarizing a pull request for a code review team.

PULL REQUEST: "${title}"
AUTHOR: ${author}
MERGING: ${sourceBranch} → ${targetBranch}
RISK LEVEL: ${impact.riskLevel.toUpperCase()}

DIRECTLY CHANGED FEATURES (${impact.changedFeatures.length}):
${impact.changedFeatures.map((f) => `- ${f.featureName}`).join("\n") || "- None"}

CASCADE-AFFECTED FEATURES (${impact.affectedFeatures.length}):
${impact.affectedFeatures.map((f) => `- ${f.featureName}`).join("\n") || "- None"}

CHANGED API ROUTES (${impact.changedRoutes.length}):
${impact.changedRoutes.map((r) => `- ${r.method} ${r.path}`).join("\n") || "- None"}

CHANGED DATABASE COLLECTIONS (${impact.changedCollections.length}):
${impact.changedCollections.join(", ") || "- None"}

Respond with ONLY a valid JSON object (no markdown fences):

{
  "businessSummary": "2-3 sentences explaining what this PR changes from a product/user perspective",
  "technicalSummary": "2-3 sentences explaining the technical changes",
  "architectureImpact": "how this PR affects the overall architecture, or 'Minimal — no architectural changes'",
  "risks": ["specific risk 1", "specific risk 2"],
  "suggestedReviewAreas": ["area to focus on during review 1", "area 2"]
}

Rules:
- businessSummary must be understandable to a non-engineer
- risks and suggestedReviewAreas must reference actual features/routes listed above
- If no routes changed, do not mention API changes in risks
- Base everything strictly on the impact data provided — do not invent changes
`.trim();
  }

  private parseResponse(raw: string): {
    businessSummary: string;
    technicalSummary: string;
    architectureImpact: string;
    risks: string[];
    suggestedReviewAreas: string[];
  } {
    const cleaned = raw.replace(/```json\n?|```\n?/g, "").trim();
    return JSON.parse(cleaned);
  }

  private renderMarkdown(
    title: string,
    author: string,
    prNumber: number,
    sourceBranch: string,
    targetBranch: string,
    impact: PRImpactResult,
    ai: ReturnType<typeof this.parseResponse>
  ): string {
    return `
## PR #${prNumber} — ${title}

**Author:** ${author}
**Branch:** \`${sourceBranch}\` → \`${targetBranch}\`
**Risk Level:** ${RISK_EMOJI[impact.riskLevel]} ${impact.riskLevel.toUpperCase()}

---

### Business Summary
${ai.businessSummary}

### Technical Summary
${ai.technicalSummary}

### Architecture Impact
${ai.architectureImpact}

### Changed Features
${impact.changedFeatures.length > 0
  ? impact.changedFeatures.map((f) => `- ✏️ ${f.featureName}`).join("\n")
  : "- No features directly changed"}

${impact.affectedFeatures.length > 0 ? `### Cascade-Affected Features
${impact.affectedFeatures.map((f) => `- ⚡ ${f.featureName}`).join("\n")}` : ""}

${impact.changedRoutes.length > 0 ? `### Changed API Routes
${impact.changedRoutes.map((r) => `- \`${r.method} ${r.path}\``).join("\n")}` : ""}

### Potential Risks
${ai.risks.length > 0 ? ai.risks.map((r) => `- ⚠️ ${r}`).join("\n") : "- No significant risks identified"}

### Suggested Review Areas
${ai.suggestedReviewAreas.map((a) => `- 🔍 ${a}`).join("\n")}
`.trim();
  }
}