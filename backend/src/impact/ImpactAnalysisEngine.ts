import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import type { ImpactResult, AffectedDoc } from "./models/ImpactResult";

const MAX_DEPTH = 6; // prevents full-graph traversal on highly-coupled codebases

export class ImpactAnalysisEngine {
  static async analyze(
    projectId: string,
    changedEntityId: string
  ): Promise<ImpactResult> {
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) throw new Error("No knowledge model found");

    const features = await FeatureGraphRepository.listFeatures(projectId);

    // ── Step 1: build adjacency map from relationships ─────────────────
    // Directed — impact flows "downstream" (files that depend ON the changed entity)
    // and "upstream" (files the changed entity depends ON, for chain reactions)
    // We traverse BOTH directions: a change in A can affect anything that uses A
    const downstream = new Map<string, Set<string>>(); // A imports B → A affected if B changes
    const upstream = new Map<string, Set<string>>();   // B is imported by A → B affects A

    for (const rel of knowledge.relationships) {
      if (!downstream.has(rel.targetId)) downstream.set(rel.targetId, new Set());
      downstream.get(rel.targetId)!.add(rel.sourceId); // things that USE the target

      if (!upstream.has(rel.sourceId)) upstream.set(rel.sourceId, new Set());
      upstream.get(rel.sourceId)!.add(rel.targetId); // things this entity uses
    }

    // ── Step 2: BFS from changed entity — collect all reachable nodes ──
    const visited = new Set<string>();
    const queue: { id: string; depth: number }[] = [
      { id: changedEntityId, depth: 0 },
    ];
    let maxDepthReached = 0;

    while (queue.length > 0) {
      const { id, depth } = queue.shift()!;
      if (visited.has(id) || depth > MAX_DEPTH) continue;

      visited.add(id);
      maxDepthReached = Math.max(maxDepthReached, depth);

      // Traverse downstream: everything that imports/uses this entity
      for (const neighbor of downstream.get(id) ?? []) {
        if (!visited.has(neighbor)) {
          queue.push({ id: neighbor, depth: depth + 1 });
        }
      }
    }

    visited.delete(changedEntityId); // exclude the changed entity itself from results

    // ── Step 3: classify affected entities ────────────────────────────
    const affectedFiles = new Set<string>();
    const affectedRouteIds = new Set<string>();

    const fileIds = new Set(knowledge.files.map((f) => f.id));
    const routeIds = new Set(knowledge.routes.map((r) => r.id));

    for (const entityId of visited) {
      if (fileIds.has(entityId)) affectedFiles.add(entityId);
      if (routeIds.has(entityId)) affectedRouteIds.add(entityId);
    }

    // ── Step 4: affected features ─────────────────────────────────────
    const affectedFeatureSet = new Set<string>();
    for (const feature of features) {
      const allFeatureEntities = [
        ...feature.routes, ...feature.controllers, ...feature.services,
        ...feature.repositories, ...feature.components, ...feature.middleware,
        ...feature.collections, ...feature.externalApis,
      ];

      const isAffected =
        allFeatureEntities.includes(changedEntityId) ||
        allFeatureEntities.some((eid) => visited.has(eid));

      if (isAffected) affectedFeatureSet.add(feature.featureId);
    }

    const affectedFeatures = features
      .filter((f) => affectedFeatureSet.has(f.featureId))
      .map((f) => ({ featureId: f.featureId, featureName: f.name }));

    // ── Step 5: affected routes ────────────────────────────────────────
    const affectedRoutes = knowledge.routes
      .filter((r) => affectedRouteIds.has(r.id))
      .map((r) => ({ method: r.method, path: r.path }));

    // ── Step 6: affected docs — find stored docs that cover affected entities
    const affectedDocs: AffectedDoc[] = [];

    for (const feature of affectedFeatures) {
      const doc = await DocumentationRepository.findByReference(
        projectId, "file", feature.featureId
      );
      if (doc) {
        affectedDocs.push({
          type: "feature",
          referenceId: feature.featureId,
          title: feature.featureName,
        });
      }
    }

    for (const filePath of affectedFiles) {
      const doc = await DocumentationRepository.findByReference(
        projectId, "file", filePath
      );
      if (doc) {
        affectedDocs.push({ type: "file", referenceId: filePath, title: filePath });
      }
    }

    return {
      changedEntityId,
      changedEntityType: this.inferEntityType(changedEntityId, knowledge),
      affectedFiles: Array.from(affectedFiles),
      affectedFeatures,
      affectedRoutes,
      affectedDocs,
      traversalDepth: maxDepthReached,
      totalAffected: visited.size,
    };
  }

  private static inferEntityType(entityId: string, knowledge: any): string {
    if (knowledge.files.some((f: any) => f.id === entityId)) return "file";
    if (knowledge.routes.some((r: any) => r.id === entityId)) return "route";
    if (knowledge.services.some((s: any) => s.id === entityId)) return "service";
    if (knowledge.repositories.some((r: any) => r.id === entityId)) return "repository";
    if (knowledge.components.some((c: any) => c.id === entityId)) return "component";
    return "unknown";
  }
}