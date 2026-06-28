import path from "path";
import Project from "../../../models/Project";
import { DocumentationRepository } from "../../../repositories/DocumentationRepository";
import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../../../repositories/DependencyEdgeRepository";
import { ModuleDiscoveryService } from "../../../services/module/ModuleDiscoveryService";
import type { RepositoryDocumentationContext } from "../../../types/repository";

export class RepositoryContextBuilder {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async build(): Promise<RepositoryDocumentationContext> {
    const project = await Project.findById(this.projectId);
    if (!project) throw new Error("Project not found");

    const discovery = new ModuleDiscoveryService(this.projectId);
    const moduleMap = await discovery.discoverFromSubsystems();

    // Step 1: pull stored MODULE summaries
    const moduleSummaries: string[] = [];
    const moduleNames: string[] = [];

    for (const [moduleName] of moduleMap.entries()) {
      moduleNames.push(moduleName);
      const referenceId = `module:${moduleName}`;
      const moduleDoc = await DocumentationRepository.findByReference(
        this.projectId, "module", referenceId
      );

      if (moduleDoc && moduleDoc.status === "COMPLETED") {
        const overviewMatch = moduleDoc.markdown.match(/## Overview\s*\n([^#]+)/);
        const summary = overviewMatch
          ? `${discovery.getDisplayName(moduleName)}: ${overviewMatch[1].trim().slice(0, 300)}`
          : `${discovery.getDisplayName(moduleName)}: documented`;
        moduleSummaries.push(summary);
      } else {
        moduleSummaries.push(`${moduleName}: not yet documented`);
      }
    }

    // Step 2: aggregate stats + routes + components from AST
    const allAnalyses = await FileAnalysisRepository.findByProject(this.projectId);
    const routes: { method: string; path: string }[] = [];
    const reactComponents: string[] = [];
    const technologies = new Set<string>();
    let totalFunctions = 0;
    let totalClasses = 0;

    for (const analysis of allAnalyses) {
      totalFunctions += analysis.functions.length;
      totalClasses += analysis.classes.length;
      analysis.routes.forEach((r) => routes.push({ method: r.method, path: r.path }));
      analysis.reactComponents.forEach((rc) => reactComponents.push(rc.name));

      const ext = path.extname(analysis.filePath);
      if (ext === ".ts" || ext === ".tsx") technologies.add("TypeScript");
      if (ext === ".tsx" || ext === ".jsx") technologies.add("React");
      analysis.imports.forEach((imp) => {
        if (imp.module === "express") technologies.add("Express");
        if (imp.module === "mongoose") technologies.add("MongoDB/Mongoose");
        if (imp.module === "@xyflow/react") technologies.add("React Flow");
      });
    }

    // Step 3: top-level dependency edges (sample — not all)
    const edges = await DependencyEdgeRepository.findByProject(this.projectId);
    const topLevelEdges = edges.slice(0, 30).map((e) => ({
      source: path.basename(e.source),
      target: path.basename(e.target),
    }));

    return {
      projectName: project.name,
      totalFiles: allAnalyses.length,
      totalFunctions,
      totalClasses,
      modules: moduleNames,
      moduleSummaries,
      routes,
      reactComponents: [...new Set(reactComponents)],
      technologies: Array.from(technologies),
      topLevelEdges,
    };
  }
}