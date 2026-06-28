import { DocumentationContextBuilder } from "../context/DocumentationContextBuilder";
import { generateFunctionPrompt } from "../prompts/FunctionPrompt";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { createAIProvider } from "../../../providers/ai/AIProviderFactory";
import type { AIProvider } from "../../../providers/ai/AIProvider";
import type { FunctionInfo, ClassInfo } from "../../../types/analysis";

interface GenerateResult {
  functionName: string;
  markdown: string;
}

export class FunctionDocumentationGenerator {
  private aiProvider: AIProvider;
  private contextBuilder: DocumentationContextBuilder;
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
    this.aiProvider = createAIProvider();
    this.contextBuilder = new DocumentationContextBuilder(projectId);
  }

  async generateForFunction(
    filePath: string,
    fn: FunctionInfo,
    parentClass?: ClassInfo
  ): Promise<GenerateResult> {
    // Step 1: build rich context
    const context = await this.contextBuilder.buildFunctionContext(
      filePath,
      fn,
      parentClass
    );

    console.log(`[FunctionDocmentatiogenerator] contex build kr diya: ${fn.name} in ${filePath}`);

    // Step 2: build prompt
    const prompt = generateFunctionPrompt(context);

    console.log(`[FunctionDocmentatiogenerator] prompt build kr diya: ${fn.name} in ${filePath}`);

    // Step 3: call AI
    const markdown = await this.aiProvider.generate(prompt);

    console.log("markdown(ai respose of fuction doc) in fuctiondocumantationgenerator : ",markdown,"for fuction",fn.name);

    // Step 4: store
    const referenceId = `${filePath}::${fn.name}`;
    await DocumentationRepository.save(
      this.projectId,
      "function",
      referenceId,
      markdown
    );

    return { functionName: fn.name, markdown };
  }
}