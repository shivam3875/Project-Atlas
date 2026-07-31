import Project from "../../models/Project";
import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";
import type { ArchitectureContext } from "../models/ArchitectureContext";

export class ArchitectureContextBuilder {
  static async build(projectId: string): Promise<ArchitectureContext> {
    const project = await Project.findById(projectId);
    if (!project) throw new Error("Project not found");

    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) throw new Error("No knowledge model found");

    const features = await FeatureGraphRepository.listFeatures(projectId);
    const relations = await FeatureGraphRepository.getFeatureRelations(projectId);

    // ── Features summary ──────────────────────────────────────────────
    const featureSummaries = features.map((f) => ({
      id: f.featureId,
      name: f.name,
      routeCount: f.routes.length,
      serviceCount: f.services.length,
      confidence: f.confidence,
    }));

    // ── Layers — count entities by architectural role ──────────────────
    const layers = [
      {
        name: "Controllers",
        count: knowledge.classes.filter((c) =>
          c.name.toLowerCase().includes("controller")
        ).length,
        examples: knowledge.classes
          .filter((c) => c.name.toLowerCase().includes("controller"))
          .slice(0, 3)
          .map((c) => c.name),
      },
      {
        name: "Services",
        count: knowledge.services.length,
        examples: knowledge.services.slice(0, 3).map((s) => s.name),
      },
      {
        name: "Repositories",
        count: knowledge.repositories.length,
        examples: knowledge.repositories.slice(0, 3).map((r) => r.name),
      },
      {
        name: "React Components",
        count: knowledge.components.length,
        examples: knowledge.components.slice(0, 3).map((c) => c.name),
      },
      {
        name: "Middleware",
        count: knowledge.middleware.length,
        examples: knowledge.middleware.slice(0, 3).map((m) => m.name),
      },
    ];

    // ── External APIs — mapped to which features use them ──────────────
    const externalApis = knowledge.externalApis.map((api) => {
      const usedByFeatures = features
        .filter((f) => f.externalApis.includes(api.id))
        .map((f) => f.name);
      return { name: api.name, category: api.category, usedByFeatures };
    });

    // ── Databases — collections mapped to features ──────────────────────
    const databases = knowledge.collections.map((col) => {
      const usedByFeatures = features
        .filter((f) => f.collections.includes(col.id))
        .map((f) => f.name);
      return { name: col.name, usedByFeatures };
    });

    // ── Feature dependency graph — resolved to readable names ───────────
    const featureNameMap = new Map(features.map((f) => [f.featureId, f.name]));
    const featureDependencyGraph = relations.map((r) => ({
      source: featureNameMap.get(r.sourceFeature) ?? r.sourceFeature,
      target: featureNameMap.get(r.targetFeature) ?? r.targetFeature,
      relation: r.relation,
    }));

    return {
      projectName: project.name,
      totalFiles: knowledge.files.length,
      features: featureSummaries,
      layers,
      externalApis,
      databases,
      featureDependencyGraph,
    };
  }
}