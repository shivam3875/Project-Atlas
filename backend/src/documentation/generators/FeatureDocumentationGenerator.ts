import { FeatureContextBuilder } from "../context/FeatureContextBuilder";
import { buildFeaturePrompt } from "../prompts/FeaturePromptBuilder";
import { createAIProvider } from "../../providers/ai/AIProviderFactory";
import { FeatureDocumentationRepository } from "../FeatureDocumentationRepository";
import type { AIProvider } from "../../providers/ai/AIProvider";
import type {
  FeatureDocumentation,
  EntryPoint,
  DatabaseUsage,
  DependencyReference,
} from "../models/FeatureDocumentation";

interface AIResponseShape {
  summary: string;
  overview: string;
  responsibilities: string[];
  internalFlow: { title: string; content: string }[];
  extensionGuide: string;
}

export class FeatureDocumentationGenerator {
  private aiProvider: AIProvider;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async generate(featureId: string): Promise<FeatureDocumentation> {
    // Step 1: build context — pure knowledge, no source code
    const context = await FeatureContextBuilder.build(this.projectId, featureId);
    if (!context) {
      throw new Error(`Feature not found: ${featureId}`);
    }

    // Step 2: build prompt
    const prompt = buildFeaturePrompt(context);

    // Step 3: call AI — ONE call per feature
    const rawResponse = await this.aiProvider.generate(prompt);
    const aiData = this.parseAIResponse(rawResponse);

    // Step 4: assemble structured fields deterministically from context
    // (entry points, routes, database, dependencies don't need AI — they're facts)
    const entryPoints: EntryPoint[] = [
      ...context.routes.map((r) => ({
        type: "route" as const,
        label: `${r.method} ${r.path}`,
        entityId: `${r.method}:${r.path}`,
      })),
      ...context.components
        .filter((c) => c.name.toLowerCase().includes("page"))
        .map((c) => ({
          type: "component" as const,
          label: c.name,
          entityId: c.name,
        })),
    ];

    const database: DatabaseUsage[] = context.collections.map((c) => ({
      collectionName: c.name,
      entityId: c.name,
      usedBy: context.repositories
        .filter((r) => r.collectionsUsed.includes(c.name))
        .map((r) => r.name),
    }));

    const dependencies: DependencyReference[] = context.dependencies.map((d) => ({
      featureId: d.featureId,
      featureName: d.featureName,
      relation: d.relation,
    }));

    // Step 5: combine into final FeatureDocumentation
    const doc: FeatureDocumentation = {
      featureId,
      projectId: this.projectId,
      title: context.feature,
      summary: aiData.summary,
      overview: aiData.overview,
      responsibilities: aiData.responsibilities,
      entryPoints,
      routes: context.routes.map((r) => `${r.method}:${r.path}`),
      database,
      dependencies,
      internalFlow: aiData.internalFlow,
      extensionGuide: aiData.extensionGuide,
      sections: [], // reserved for future feature-specific additions
      markdown: "", // generated next — see renderMarkdown
      generatedAt: new Date(),
    };

    doc.markdown = this.renderMarkdown(doc);

    // Step 6: persist
    await FeatureDocumentationRepository.save(doc);

    return doc;
  }

  private parseAIResponse(raw: string): AIResponseShape {
    try {
      // Strip markdown code fences if the model wrapped the JSON anyway
      const cleaned = raw.replace(/```json\n?|```\n?/g, "").trim();
      return JSON.parse(cleaned);
    } catch (err) {
      throw new Error(
        `Failed to parse AI response as JSON: ${(err as Error).message}\nRaw: ${raw.slice(0, 200)}`
      );
    }
  }

  // Markdown is rendered LAST, from structured data — never the source of truth
  private renderMarkdown(doc: FeatureDocumentation): string {
    const parts: string[] = [];

    parts.push(`# ${doc.title}`);
    parts.push(`\n${doc.summary}\n`);

    parts.push(`## Overview\n${doc.overview}`);

    parts.push(`## Responsibilities`);
    parts.push(doc.responsibilities.map((r) => `- ${r}`).join("\n"));

    if (doc.entryPoints.length > 0) {
      parts.push(`## Entry Points`);
      parts.push(doc.entryPoints.map((e) => `- ${e.label}`).join("\n"));
    }

    if (doc.routes.length > 0) {
      parts.push(`## API`);
      parts.push(doc.routes.map((r) => `- ${r}`).join("\n"));
    }

    if (doc.database.length > 0) {
      parts.push(`## Database`);
      parts.push(
        doc.database
          .map((d) => `- **${d.collectionName}** — used by: ${d.usedBy.join(", ") || "none"}`)
          .join("\n")
      );
    }

    if (doc.internalFlow.length > 0) {
      parts.push(`## Internal Flow`);
      for (const flow of doc.internalFlow) {
        parts.push(`### ${flow.title}\n${flow.content}`);
      }
    }

    if (doc.dependencies.length > 0) {
      parts.push(`## Dependencies`);
      parts.push(
        doc.dependencies.map((d) => `- ${d.relation} ${d.featureName}`).join("\n")
      );
    }

    parts.push(`## Extension Guide\n${doc.extensionGuide}`);

    return parts.join("\n\n");
  }
}