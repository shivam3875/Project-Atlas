import path from "path";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../../../repositories/DependencyEdgeRepository";
import type { SubsystemDocumentationContext } from "../../../types/subsystem";

export class SubsystemContextBuilder {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async build(
    subsystemName: string,
    parentFolder: string,
    filePaths: string[]
  ): Promise<SubsystemDocumentationContext> {
    const fileSet = new Set(filePaths);

    // Step 1: pull stored FILE docs (not raw code)
    const fileSummaries: string[] = [];
    const internalComponents: string[] = [];
    const routes: { method: string; path: string; handlerName: string }[] = [];

    for (const filePath of filePaths) {
      // Get file doc summary
      const fileDoc = await DocumentationRepository.findByReference(
        this.projectId,
        "file",
        filePath
      );

      if (fileDoc && fileDoc.status === "COMPLETED" && fileDoc.markdown) {
        // Extract Responsibilities section as the summary
        const respMatch = fileDoc.markdown.match(
          /## Responsibilities\s*\n([^#]+)/
        );
        const summary = respMatch
          ? `${path.basename(filePath)}: ${respMatch[1].trim().slice(0, 200)}`
          : `${path.basename(filePath)}: documented`;
        fileSummaries.push(summary);
      } else {
        // Fallback to AST metadata
        fileSummaries.push(`${path.basename(filePath)}: not yet documented`);
      }

      // Collect components and routes from AST
      const analysis = await FileAnalysisRepository.findByFile(
        this.projectId,
        filePath
      );

      if (analysis) {
        analysis.classes.forEach((c) => internalComponents.push(c.name));
        analysis.routes.forEach((r) => routes.push(r));
      }
    }

    // Step 2: cross-subsystem dependency awareness
    const edges = await DependencyEdgeRepository.findByProject(this.projectId);
    const externalIncoming = new Set<string>();
    const externalOutgoing = new Set<string>();

    for (const edge of edges) {
      const sourceInSubsystem = fileSet.has(edge.source);
      const targetInSubsystem = fileSet.has(edge.target);

      if (!sourceInSubsystem && targetInSubsystem) {
        externalIncoming.add(path.basename(edge.source));
      }
      if (sourceInSubsystem && !targetInSubsystem) {
        externalOutgoing.add(path.basename(edge.target));
      }
    }

    return {
      subsystemName,
      parentFolder,
      files: filePaths.map((f) => path.basename(f)),
      fileSummaries,
      internalComponents,
      routes,
      incomingDependencies: Array.from(externalIncoming),
      outgoingDependencies: Array.from(externalOutgoing),
    };
  }
}