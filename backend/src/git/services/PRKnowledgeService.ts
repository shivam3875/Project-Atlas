import path from "path";
import { ASTAnalyzer } from "../../analyzers/ast/ASTAnalyzer";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import { buildDependencyGraph } from "../../services/graph/buildDependencyGraph";
import { KnowledgeExtractionEngine } from "../../Knowledge/KnowledgeExtractionEngine";
import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";
import { ImpactAnalysisEngine } from "../../impact/ImpactAnalysisEngine";
import Project from "../../models/Project";
import type { PRImpactResult } from "../models/PRModels";

export class PRKnowledgeService {
  // Builds a temporary, in-memory knowledge snapshot for PR-changed files
  // without touching the main project's stored knowledge
  static async buildPRImpact(
    projectId: string,
    changedFiles: { added: string[]; modified: string[]; removed: string[] }
  ): Promise<PRImpactResult> {
    const project = await Project.findById(projectId);
    if (!project || !project.localPath) {
      throw new Error("Project not found or not cloned");
    }

    const toAnalyze = [
      ...changedFiles.added,
      ...changedFiles.modified,
    ].filter((f) => /\.(ts|tsx|js|jsx)$/.test(f));

    // Step 1: re-analyze changed files in memory (don't save — this is PR-scoped)
    const analyzer = new ASTAnalyzer();
    const prFileAnalyses: any[] = [];

    for (const relativePath of toAnalyze) {
      try {
        const absolutePath = path.join(project.localPath, relativePath);
        const result = analyzer.analyzeFile(absolutePath);
        prFileAnalyses.push(result);
      } catch {
        // skip unparseable files
      }
    }

    // Step 2: determine which features are directly touched by the PR
    const features = await FeatureGraphRepository.listFeatures(projectId);
    const changedFilePaths = new Set(toAnalyze);

    const changedFeatures = features.filter((f) => {
      const featureFiles = [
        ...f.controllers, ...f.services, ...f.repositories,
        ...f.components, ...f.middleware,
      ];
      return featureFiles.some((entityId) => {
        const filePath = entityId.split("::")[0];
        return changedFilePaths.has(filePath);
      });
    }).map((f) => ({ featureId: f.featureId, featureName: f.name }));

    // Step 3: collect changed routes and collections from PR file analyses
    const changedRoutes: { method: string; path: string }[] = [];
    const changedCollections: string[] = [];

    for (const analysis of prFileAnalyses) {
      analysis.routes?.forEach((r: any) => {
        changedRoutes.push({ method: r.method, path: r.path });
      });
    }

    // Step 4: run impact analysis on the EXISTING graph to find downstream affected entities
    const allAffectedFeatures = new Map<string, string>();
    for (const filePath of toAnalyze) {
      try {
        const impact = await ImpactAnalysisEngine.analyze(projectId, filePath);
        impact.affectedFeatures.forEach((f) => {
          allAffectedFeatures.set(f.featureId, f.featureName);
        });
      } catch {
        // entity may not be in graph yet (new file)
      }
    }

    const affectedFeatures = Array.from(allAffectedFeatures.entries()).map(
      ([featureId, featureName]) => ({ featureId, featureName })
    );

    // Step 5: infer risk level
    const riskLevel = this.inferRiskLevel(
      changedFeatures.length,
      affectedFeatures.length,
      changedRoutes.length,
      changedFiles.removed.length
    );

    return {
      changedFeatures,
      changedRoutes,
      changedCollections,
      affectedFeatures,
      riskLevel,
    };
  }

  private static inferRiskLevel(
    directFeatures: number,
    cascadeFeatures: number,
    routeChanges: number,
    removedFiles: number
  ): "low" | "medium" | "high" {
    const score =
      directFeatures * 2 +
      cascadeFeatures +
      routeChanges * 3 +
      removedFiles * 4;

    if (score >= 10) return "high";
    if (score >= 4) return "medium";
    return "low";
  }
}