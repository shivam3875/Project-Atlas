import { FileDocumentationContextBuilder } from "../context/FileDocumentationContextBuilder";
import { buildFilePrompt } from "../prompts/FilePromptBuilder";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { createAIProvider } from "../../../providers/ai/AIProviderFactory";
import type { AIProvider } from "../../../providers/ai/AIProvider";
import { DocumentationDependencyRepository } from "../../../repositories/DocumentationDependencyRepository";
import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";

interface FileDocResult {
  filePath: string;
  markdown: string;
}

export class FileDocumentationGenerator {
  private aiProvider: AIProvider;
  private contextBuilder: FileDocumentationContextBuilder;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
    this.contextBuilder = new FileDocumentationContextBuilder(projectId);
  }

  async generateForFile(filePath: string): Promise<FileDocResult> {
    const referenceId = filePath;

    // Mark as GENERATING
    await DocumentationRepository.updateStatus(
      this.projectId,
      "file",
      referenceId,
      "GENERATING"
    );

    try {
      // Step 1 + 2: load file analysis + function docs → build context
      const context = await this.contextBuilder.build(filePath);

      if (!context) {
        throw new Error(`No analysis found for file: ${filePath}`);
      }

      // Step 3: build prompt — function summaries fed in, no raw code
      const prompt = buildFilePrompt(context);

      // Step 4: call AI
      const markdown = await this.aiProvider.generate(prompt);

      // Step 5: store with COMPLETED status
      await DocumentationRepository.save(
        this.projectId,
        "file",
        referenceId,
        markdown,
        "COMPLETED"
      );
      
      const fileAnalysis = await FileAnalysisRepository.findByFile(
        this.projectId, filePath
      );

      if (fileAnalysis) {
        const fnReferenceIds = [
          ...fileAnalysis.functions.map((fn) => `${filePath}::${fn.name}`),
          ...fileAnalysis.classes.flatMap((cls) =>
            cls.methods.map((m) => `${filePath}::${m}`)
          ),
        ];
        await DocumentationDependencyRepository.save(
          this.projectId, "file", filePath, fnReferenceIds
        );
      }

      return { filePath, markdown };
    } catch (err) {
      await DocumentationRepository.updateStatus(
        this.projectId,
        "file",
        referenceId,
        "FAILED"
      );
      throw err;
    }
  }
}