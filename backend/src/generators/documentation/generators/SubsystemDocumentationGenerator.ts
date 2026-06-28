import { SubsystemContextBuilder } from "../context/SubsystemContextBuilder";
import { buildSubsystemPrompt } from "../prompts/SubsystemPromptBuilder";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { SubsystemRepository } from "../../../repositories/SubsystemRepository";
import { SubsystemDiscoveryService } from "../../../services/subsystem/SubsystemDiscoveryService";
import { createAIProvider } from "../../../providers/ai/AIProviderFactory";
import type { AIProvider } from "../../../providers/ai/AIProvider";
import { DocumentationDependencyRepository } from "../../../repositories/DocumentationDependencyRepository";

interface SubsystemDocResult {
  subsystemName: string;
  markdown: string;
}

interface AllSubsystemsSummary {
  total: number;
  completed: number;
  failed: number;
}

export class SubsystemDocumentationGenerator {
  private aiProvider: AIProvider;
  private contextBuilder: SubsystemContextBuilder;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
    this.contextBuilder = new SubsystemContextBuilder(projectId);
  }

  async generateForSubsystem(
    name: string,
    displayName: string,
    parentFolder: string,
    filePaths: string[]
  ): Promise<SubsystemDocResult> {
    const referenceId = name;

    await DocumentationRepository.updateStatus(
      this.projectId,
      "module", // reusing "module" type for subsystem — keeps schema clean
      referenceId,
      "GENERATING"
    );

    try {
      // Receives file summaries, never raw code
      const context = await this.contextBuilder.build(
        displayName,
        parentFolder,
        filePaths
      );

      const prompt = buildSubsystemPrompt(context);
      const markdown = await this.aiProvider.generate(prompt);

      await DocumentationRepository.save(
        this.projectId,
        "module",
        referenceId,
        markdown,
        "COMPLETED"
      );

      const fileReferenceIds = filePaths; // filePaths already available in generateForSubsystem()
      await DocumentationDependencyRepository.save(
      this.projectId, "module", referenceId, fileReferenceIds
      );

      return { subsystemName: displayName, markdown };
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

  async generateAll(): Promise<AllSubsystemsSummary> {
    // Step 1: discover subsystems from file paths
    const discoveryService = new SubsystemDiscoveryService(this.projectId);
    const subsystems = await discoveryService.discoverAndSave();

    let completed = 0;
    let failed = 0;

    for (const subsystem of subsystems) {
      try {
        await this.generateForSubsystem(
          subsystem.name,
          subsystem.displayName,
          subsystem.parentFolder,
          subsystem.files
        );
        completed++;
        console.log(`  ✓ Subsystem: ${subsystem.displayName}`);
      } catch (err) {
        failed++;
        console.error(
          `  ✗ Subsystem: ${subsystem.displayName}:`,
          (err as Error).message
        );
      }
    }

    return { total: subsystems.length, completed, failed };
  }
}