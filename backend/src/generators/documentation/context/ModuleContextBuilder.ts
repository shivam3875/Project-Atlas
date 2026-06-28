import path from "path";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { SubsystemRepository } from "../../../repositories/SubsystemRepository";
import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../../../repositories/DependencyEdgeRepository";
import type { ModuleDocumentationContext } from "../../../types/module";

export class ModuleContextBuilder {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async build(
    moduleName: string,
    subsystemNames: string[]
  ): Promise<ModuleDocumentationContext> {
    const subsystemSummaries: string[] = [];
    const allComponents: string[] = [];
    const routes: { method: string; path: string }[] = [];
    const allFilePaths: string[] = [];

    // Step 1: pull stored SUBSYSTEM docs (not file docs, not raw code)
    for (const subsystemName of subsystemNames) {
      const subsystemDoc = await DocumentationRepository.findByReference(
        this.projectId,
        "module", // subsystems stored under "module" type
        subsystemName
      );

      if (subsystemDoc && subsystemDoc.status === "COMPLETED") {
        // Extract Purpose section as the summary
        const purposeMatch = subsystemDoc.markdown.match(
          /## Purpose\s*\n([^#]+)/
        );
        const summary = purposeMatch
          ? `${subsystemName}: ${purposeMatch[1].trim().slice(0, 250)}`
          : `${subsystemName}: documented`;
        subsystemSummaries.push(summary);
      } else {
        subsystemSummaries.push(`${subsystemName}: not yet documented`);
      }

      // Collect files + AST metadata from this subsystem
      const subsystem = await SubsystemRepository.findByName(
        this.projectId,
        subsystemName
      );

      if (subsystem) {
        allFilePaths.push(...subsystem.files);

        for (const filePath of subsystem.files) {
          const analysis = await FileAnalysisRepository.findByFile(
            this.projectId,
            filePath
          );
          if (analysis) {
            analysis.classes.forEach((c) => allComponents.push(c.name));
            analysis.routes.forEach((r) =>
              routes.push({ method: r.method, path: r.path })
            );
          }
        }
      }
    }

    // Step 2: cross-module dependency awareness
    const fileSet = new Set(allFilePaths);
    const edges = await DependencyEdgeRepository.findByProject(this.projectId);
    const externalIncoming = new Set<string>();
    const externalOutgoing = new Set<string>();

    for (const edge of edges) {
      const sourceIn = fileSet.has(edge.source);
      const targetIn = fileSet.has(edge.target);

      if (!sourceIn && targetIn) externalIncoming.add(path.basename(edge.source));
      if (sourceIn && !targetIn) externalOutgoing.add(path.basename(edge.target));
    }

    // Step 3: infer technologies
    const technologies = new Set<string>();
    for (const filePath of allFilePaths) {
      const ext = path.extname(filePath);
      if (ext === ".ts" || ext === ".tsx") technologies.add("TypeScript");
      if (ext === ".tsx" || ext === ".jsx") technologies.add("React");
    }

    return {
      moduleName,
      subsystems: subsystemNames,
      subsystemSummaries,
      allComponents: [...new Set(allComponents)],
      routes,
      incomingDependencies: Array.from(externalIncoming),
      outgoingDependencies: Array.from(externalOutgoing),
      technologies: Array.from(technologies),
    };
  }
}