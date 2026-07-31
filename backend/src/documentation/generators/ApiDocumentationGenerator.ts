import { ApiContextBuilder } from "../context/ApiContextBuilder";
import { buildApiEndpointPrompt } from "../prompts/ApiPromptBuilder";
import { createAIProvider } from "../../providers/ai/AIProviderFactory";
import { ApiDocumentationRepository } from "../ApiDocumentationRepository";
import type { AIProvider } from "../../providers/ai/AIProvider";
import type { ApiDocumentation } from "../models/ApiDocumentation";

interface AiApiResponse {
  purpose: string;
  authenticationRequired: boolean;
  authenticationNotes: string;
  validationNotes: string;
  commonErrors: string[];
  businessRules: string[];
}

export class ApiDocumentationGenerator {
  private aiProvider: AIProvider;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async generate(routeId: string): Promise<ApiDocumentation> {
    // Mechanical part — zero AI
    const mechanical = await ApiContextBuilder.buildMechanical(
      this.projectId,
      routeId
    );
    if (!mechanical) throw new Error(`Route not found: ${routeId}`);

    // AI part — one call, only for reasoning fields
    const prompt = buildApiEndpointPrompt(mechanical);
    const raw = await this.aiProvider.generate(prompt);
    const ai = this.parseResponse(raw);

    const doc: ApiDocumentation = {
      routeId,
      projectId: this.projectId,
      featureId: mechanical.featureId ?? undefined,
      method: mechanical.method,
      path: mechanical.path,
      controller: mechanical.controller,
      handlerName: mechanical.handlerName,
      middleware: mechanical.middleware,
      requestType: mechanical.requestType,
      responseType: mechanical.responseType,
      purpose: ai.purpose,
      authenticationRequired: ai.authenticationRequired,
      authenticationNotes: ai.authenticationNotes,
      validationNotes: ai.validationNotes,
      commonErrors: ai.commonErrors,
      businessRules: ai.businessRules,
      markdown: "",
      generatedAt: new Date(),
    };

    doc.markdown = this.renderMarkdown(doc);
    await ApiDocumentationRepository.save(doc);

    return doc;
  }

  private parseResponse(raw: string): AiApiResponse {
    const cleaned = raw.replace(/```json\n?|```\n?/g, "").trim();
    return JSON.parse(cleaned);
  }

  private renderMarkdown(doc: ApiDocumentation): string {
    return `
### ${doc.method} ${doc.path}

${doc.purpose}

**Controller:** ${doc.controller ?? "N/A"}
**Handler:** ${doc.handlerName}
**Middleware:** ${doc.middleware.join(", ") || "None"}
**Authentication:** ${doc.authenticationRequired ? "Required" : "Not required"} — ${doc.authenticationNotes}

**Request:** ${doc.requestType}
**Response:** ${doc.responseType}
**Validation:** ${doc.validationNotes}

**Common Errors:**
${doc.commonErrors.map((e) => `- ${e}`).join("\n")}

**Business Rules:**
${doc.businessRules.map((r) => `- ${r}`).join("\n")}
`.trim();
  }
}