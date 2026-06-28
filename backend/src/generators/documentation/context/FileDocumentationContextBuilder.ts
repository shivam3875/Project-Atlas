import path from "path";
import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { DependencyEdgeRepository } from "../../../repositories/DependencyEdgeRepository";
import type { FileDocumentationContext } from "../../../types/documentation";

export class FileDocumentationContextBuilder {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async build(filePath: string): Promise<FileDocumentationContext | null> {
    // Step 1: load AST analysis for this file
    const fileAnalysis = await FileAnalysisRepository.findByFile(
      this.projectId,
      filePath
    );

    if (!fileAnalysis) return null;

    // Step 2: load ALL stored function docs for this file from Mongo
    // Key insight: we read summaries, never raw source code again
    const allFunctionNames = [
      ...fileAnalysis.functions.map((f) => f.name),
      ...fileAnalysis.classes.flatMap((c) => c.methods),
    ];

    const functionSummaries: string[] = [];

    for (const fnName of allFunctionNames) {
      const referenceId = `${filePath}::${fnName}`;
      const doc = await DocumentationRepository.findByReference(
        this.projectId,
        "function",
        referenceId
      );

      if (doc && doc.status === "COMPLETED" && doc.markdown) {
        // Extract just the first meaningful paragraph — Purpose section
        // Full markdown is too long; we want the summary only
        const purposeMatch = doc.markdown.match(
          /\*\*Purpose\*\*\s*\n([^\n*#]+)/
        );
        const summary = purposeMatch
          ? `${fnName}: ${purposeMatch[1].trim()}`
          : `${fnName}: ${doc.markdown.slice(0, 150).trim()}`;

        functionSummaries.push(summary);
      } else {
        // Function doc not generated yet — use AST metadata as fallback
        const fn = fileAnalysis.functions.find((f) => f.name === fnName);
        if (fn) {
          functionSummaries.push(
            `${fnName}(${fn.parameters.join(", ")}) → ${fn.returnType}`
          );
        }
      }
    }

    // Step 3: build dependency maps
    const edges = await DependencyEdgeRepository.findByProject(this.projectId);
    const incoming: string[] = [];
    const outgoing: string[] = [];

    for (const edge of edges) {
      if (edge.target === filePath) incoming.push(path.basename(edge.source));
      if (edge.source === filePath) outgoing.push(path.basename(edge.target));
    }

    return {
      fileName: path.basename(filePath),
      filePath,
      path: path.dirname(filePath),
      imports: fileAnalysis.imports,
      exports: fileAnalysis.exports,
      functionSummaries,
      incomingDependencies: incoming,
      outgoingDependencies: outgoing,
    };
  }
}