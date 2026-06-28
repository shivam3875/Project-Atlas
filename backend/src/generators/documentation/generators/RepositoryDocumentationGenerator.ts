import { RepositoryContextBuilder } from "../context/RepositoryContextBuilder";
import {
  buildReadmePrompt,
  buildArchitecturePrompt,
  buildApiPrompt,
  buildDeveloperGuidePrompt,
} from "../prompts/RepositoryPromptBuilder";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { createAIProvider } from "../../../providers/ai/AIProviderFactory";
import type { AIProvider } from "../../../providers/ai/AIProvider";
import { DocumentationDependencyRepository } from "../../../repositories/DocumentationDependencyRepository";


type RepoDocType = "readme" | "architecture" | "api" | "developer-guide";

interface RepoDocResult {
  type: RepoDocType;
  markdown: string;
}

interface AllRepoDocsSummary {
  completed: number;
  failed: number;
  docs: RepoDocType[];
}

export class RepositoryDocumentationGenerator {
  private aiProvider: AIProvider;
  private contextBuilder: RepositoryContextBuilder;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
    this.contextBuilder = new RepositoryContextBuilder(projectId);
  }

  async generateDoc(type: RepoDocType): Promise<RepoDocResult> {
    const referenceId = `repository:${type}`;

    await DocumentationRepository.updateStatus(
      this.projectId, "repository", referenceId, "GENERATING"
    );

    try {
      const context = await this.contextBuilder.build();

      const promptMap: Record<RepoDocType, () => string> = {
        "readme": () => buildReadmePrompt(context),
        "architecture": () => buildArchitecturePrompt(context),
        "api": () => buildApiPrompt(context),
        "developer-guide": () => buildDeveloperGuidePrompt(context),
      };

      const prompt = promptMap[type]();
      const markdown = await this.aiProvider.generate(prompt);

      await DocumentationRepository.save(
        this.projectId, "repository", referenceId, markdown, "COMPLETED"
      );

      // after DocumentationRepository.save(...) inside generateDoc()
      const moduleReferenceIds = context.modules.map((m) => `module:${m}`);
      await DocumentationDependencyRepository.save(
        this.projectId, "repository", referenceId, moduleReferenceIds
      );

      console.log(`  ✓ Repository doc: ${type}`);
      return { type, markdown };
    } catch (err) {
      await DocumentationRepository.updateStatus(
        this.projectId, "repository", referenceId, "FAILED"
      );
      throw err;
    }
  }

  async generateAll(): Promise<AllRepoDocsSummary> {
    const docTypes: RepoDocType[] = [
      "readme",
      "architecture",
      "api",
      "developer-guide",
    ];

    let completed = 0;
    let failed = 0;
    const generatedDocs: RepoDocType[] = [];

    for (const type of docTypes) {
      try {
        await this.generateDoc(type);
        completed++;
        generatedDocs.push(type);
      } catch (err) {
        failed++;
        console.error(`  ✗ Repository doc ${type}:`, (err as Error).message);
      }
    }

    return { completed, failed, docs: generatedDocs };
  }
}