import { ModuleContextBuilder } from "../context/ModuleContextBuilder";
import { buildModulePrompt } from "../prompts/ModulePromptBuilder";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { ModuleDiscoveryService } from "../../../services/module/ModuleDiscoveryService";
import { createAIProvider } from "../../../providers/ai/AIProviderFactory";
import type { AIProvider } from "../../../providers/ai/AIProvider";
import { DocumentationDependencyRepository } from "../../../repositories/DocumentationDependencyRepository";


interface ModuleDocResult {
  moduleName: string;
  markdown: string;
}

interface AllModulesSummary {
  total: number;
  completed: number;
  failed: number;
}

export class ModuleDocumentationGenerator {
  private aiProvider: AIProvider;
  private contextBuilder: ModuleContextBuilder;
  private discoveryService: ModuleDiscoveryService;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
    this.contextBuilder = new ModuleContextBuilder(projectId);
    this.discoveryService = new ModuleDiscoveryService(projectId);
  }

  async generateForModule(
    moduleName: string,
    subsystemNames: string[]
  ): Promise<ModuleDocResult> {
    const displayName = this.discoveryService.getDisplayName(moduleName);
    const referenceId = `module:${moduleName}`;

    await DocumentationRepository.updateStatus(
      this.projectId,
      "module",
      referenceId,
      "GENERATING"
    );

    try {
      // Reads subsystem summaries — never raw code
      const context = await this.contextBuilder.build(displayName, subsystemNames);
      const prompt = buildModulePrompt(context);
      const markdown = await this.aiProvider.generate(prompt);

      await DocumentationRepository.save(
        this.projectId,
        "module",
        referenceId,
        markdown,
        "COMPLETED"
      );

      const subsystemReferenceIds = subsystemNames; // already available in generateForModule()
      await DocumentationDependencyRepository.save(
        this.projectId, "module", referenceId, subsystemReferenceIds
      );

      return { moduleName: displayName, markdown };
    } catch (err) {
      await DocumentationRepository.updateStatus(
        this.projectId,
        "module",
        referenceId,
        "FAILED"
      );
      throw err;
    }
  }

  async generateAll(): Promise<AllModulesSummary> {
    const moduleMap = await this.discoveryService.discoverFromSubsystems();

    let completed = 0;
    let failed = 0;

    for (const [moduleName, subsystemNames] of moduleMap.entries()) {
      try {
        await this.generateForModule(moduleName, subsystemNames);
        completed++;
        console.log(
          `  ✓ Module: ${this.discoveryService.getDisplayName(moduleName)}`
        );
      } catch (err) {
        failed++;
        console.error(
          `  ✗ Module: ${moduleName}:`,
          (err as Error).message
        );
      }
    }

    return { total: moduleMap.size, completed, failed };
  }
}