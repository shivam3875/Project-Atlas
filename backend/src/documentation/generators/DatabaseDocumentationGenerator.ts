import { DatabaseContextBuilder } from "../context/DatabaseContextBuilder";
import { buildDatabasePrompt } from "../prompts/DatabasePromptBuilder";
import { createAIProvider } from "../../providers/ai/AIProviderFactory";
import { DatabaseDocumentationRepository } from "../DatabaseDocumentationRepository";
import type { AIProvider } from "../../providers/ai/AIProvider";
import type { DatabaseDocumentation } from "../models/DatabaseDocumentation";

interface AiDatabaseResponse {
  purpose: string;
  businessRole: string;
  commonOperations: string[];
  bestPractices: string[];
}

export class DatabaseDocumentationGenerator {
  private aiProvider: AIProvider;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async generate(collectionId: string): Promise<DatabaseDocumentation> {
    const mechanical = await DatabaseContextBuilder.buildMechanical(
      this.projectId,
      collectionId
    );
    if (!mechanical) throw new Error(`Collection not found: ${collectionId}`);

    const prompt = buildDatabasePrompt(mechanical);
    const raw = await this.aiProvider.generate(prompt);
    const ai = this.parseResponse(raw);

    const doc: DatabaseDocumentation = {
      collectionId,
      projectId: this.projectId,
      featureId: mechanical.featureId,
      collectionName: mechanical.collectionName,
      fields: mechanical.fields,
      referencedByRepositories: mechanical.referencedByRepositories,
      referencedByServices: mechanical.referencedByServices,
      purpose: ai.purpose,
      businessRole: ai.businessRole,
      commonOperations: ai.commonOperations,
      bestPractices: ai.bestPractices,
      markdown: "",
      generatedAt: new Date(),
    };

    doc.markdown = this.renderMarkdown(doc);
    await DatabaseDocumentationRepository.save(doc);

    return doc;
  }

  private parseResponse(raw: string): AiDatabaseResponse {
    const cleaned = raw.replace(/```json\n?|```\n?/g, "").trim();
    return JSON.parse(cleaned);
  }

  private renderMarkdown(doc: DatabaseDocumentation): string {
    return `
### ${doc.collectionName}

${doc.purpose}

**Fields:**
${doc.fields.length > 0
  ? doc.fields.map((f) => `- ${f.name}: ${f.type}`).join("\n")
  : "- Not detected"}

**Business Role:** ${doc.businessRole}

**Referenced By:**
- Repositories: ${doc.referencedByRepositories.join(", ") || "none"}
- Services: ${doc.referencedByServices.join(", ") || "none"}

**Common Operations:**
${doc.commonOperations.map((o) => `- ${o}`).join("\n")}

**Best Practices:**
${doc.bestPractices.map((p) => `- ${p}`).join("\n")}
`.trim();
  }
}