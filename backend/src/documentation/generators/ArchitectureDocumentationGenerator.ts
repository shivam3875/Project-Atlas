import { ArchitectureContextBuilder } from "../context/ArchitectureContextBuilder";
import { buildArchitecturePrompt } from "../prompts/ArchitecturePromptBuilder";
import { MermaidGenerator } from "../diagrams/MermaidGenerator";
import { createAIProvider } from "../../providers/ai/AIProviderFactory";
import { DocumentationRepository } from "../../repositories/DocumentationRepository";
import type { AIProvider } from "../../providers/ai/AIProvider";

interface AIArchitectureResponse {
  systemOverview: string;
  layeredArchitecture: string;
  dataFlow: string;
  featureRelationships: string;
  externalIntegrations: string;
  bestPractices: string[];
  scalabilityNotes: string;
}

export class ArchitectureDocumentationGenerator {
  private aiProvider: AIProvider;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async generate(): Promise<{ markdown: string }> {
    // Step 1: build context from full knowledge graph (one AI call total)
    const context = await ArchitectureContextBuilder.build(this.projectId);

    // Step 2: AI call for prose sections
    const prompt = buildArchitecturePrompt(context);
    const rawResponse = await this.aiProvider.generate(prompt);
    const ai = this.parseResponse(rawResponse);

    // Step 3: generate diagrams deterministically — no AI
    const featureDiagram = MermaidGenerator.generateFeatureDependencyDiagram(context);
    const layeredDiagram = MermaidGenerator.generateLayeredArchitectureDiagram(context);

    // Step 4: assemble final markdown
    const markdown = this.renderMarkdown(context, ai, featureDiagram, layeredDiagram);

    await DocumentationRepository.save(
      this.projectId,
      "repository",
      "repository:architecture",
      markdown,
      "COMPLETED"
    );

    return { markdown };
  }

  private parseResponse(raw: string): AIArchitectureResponse {
    const cleaned = raw.replace(/```json\n?|```\n?/g, "").trim();
    return JSON.parse(cleaned);
  }

  private renderMarkdown(
    context: import("../models/ArchitectureContext").ArchitectureContext,
    ai: AIArchitectureResponse,
    featureDiagram: string,
    layeredDiagram: string
  ): string {
    return `
# ${context.projectName} — Architecture

## System Overview
${ai.systemOverview}

## Layered Architecture
${ai.layeredArchitecture}

\`\`\`mermaid
${layeredDiagram}
\`\`\`

## Data Flow
${ai.dataFlow}

## Feature Relationships
${ai.featureRelationships}

\`\`\`mermaid
${featureDiagram}
\`\`\`

## External Integrations
${ai.externalIntegrations}

## Best Practices
${ai.bestPractices.map((p) => `- ${p}`).join("\n")}

## Scalability Notes
${ai.scalabilityNotes}
`.trim();
  }
}