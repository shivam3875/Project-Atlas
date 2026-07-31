import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import { SnapshotRepository } from "../versioning/SnapshotRepository";
import type { ProjectKnowledge } from "../Knowledge/models";
import type {
  ArchitectureChangeset,
  EntityChange,
  DependencyChange,
  ChangeOperation,
} from "./models/ArchitectureChange";

// ── Set difference helpers ───────────────────────────────────────────

const setDiff = (
  before: Set<string>,
  after: Set<string>
): { added: string[]; removed: string[]; kept: string[] } => ({
  added: [...after].filter((x) => !before.has(x)),
  removed: [...before].filter((x) => !after.has(x)),
  kept: [...after].filter((x) => before.has(x)),
});

const toEntityChange = (
  op: ChangeOperation,
  id: string,
  name: string,
  details?: string
): EntityChange => ({ operation: op, entityId: id, name, details });

const shortName = (entityId: string): string =>
  entityId.includes("::")
    ? entityId.split("::").pop()!
    : entityId.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? entityId;

export class ArchitectureChangeDetectionService {
  static async detect(
    projectId: string,
    fromCommit: string,
    toCommit: string
  ): Promise<ArchitectureChangeset> {
    // Load both snapshots
    const [snapA, snapB] = await Promise.all([
      SnapshotRepository.getByCommit(projectId, fromCommit),
      SnapshotRepository.getByCommit(projectId, toCommit),
    ]);

    if (!snapA) throw new Error(`Snapshot not found for commit: ${fromCommit}`);
    if (!snapB) throw new Error(`Snapshot not found for commit: ${toCommit}`);

    // Load both knowledge graphs
    // We re-extract from stored analysis data at each snapshot's commit
    // For MVP: compare current knowledge against stored snapshot entity lists
    // (full per-commit knowledge storage would require archiving each knowledge
    // model separately — a worthwhile extension but not needed to detect changes)
    const currentKnowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!currentKnowledge) throw new Error("No knowledge model found");

    // ── Feature changes ─────────────────────────────────────────────
    const currentFeatures = await FeatureGraphRepository.listFeatures(projectId);
    const currentFeatureIds = new Set(currentFeatures.map((f) => f.featureId));
    const snapAFeatureIds = new Set(snapA.featureIds);
    const snapBFeatureIds = new Set(snapB.featureIds);

    const featureDiff = setDiff(snapAFeatureIds, snapBFeatureIds);
    const featureChanges: EntityChange[] = [
      ...featureDiff.added.map((id) => {
        const feature = currentFeatures.find((f) => f.featureId === id);
        return toEntityChange("added", id, feature?.name ?? id);
      }),
      ...featureDiff.removed.map((id) =>
        toEntityChange("removed", id, id)
      ),
    ];

    // ── Route changes ────────────────────────────────────────────────
    const routeDiff = setDiff(
      new Set(snapA.routeIds),
      new Set(snapB.routeIds)
    );
    const routeChanges: EntityChange[] = [
      ...routeDiff.added.map((id) => {
        const route = currentKnowledge.routes.find((r) => r.id === id);
        return toEntityChange(
          "added", id,
          route ? `${route.method} ${route.path}` : id,
          route?.handlerName
        );
      }),
      ...routeDiff.removed.map((id) => {
        // Route may not be in current knowledge — use id as name
        const [method, ...rest] = id.split(":");
        return toEntityChange("removed", id, `${method} ${rest.join(":")}` || id);
      }),
    ];

    // ── Service changes ──────────────────────────────────────────────
    const currentServiceIds = new Set(currentKnowledge.services.map((s) => s.id));
    const snapAServiceIds = new Set(snapA.serviceIds);
    const snapBServiceIds = new Set(snapB.serviceIds);

    const serviceDiff = setDiff(snapAServiceIds, snapBServiceIds);
    const serviceChanges: EntityChange[] = [
      ...serviceDiff.added.map((id) => {
        const svc = currentKnowledge.services.find((s) => s.id === id);
        return toEntityChange("added", id, svc?.name ?? shortName(id));
      }),
      ...serviceDiff.removed.map((id) =>
        toEntityChange("removed", id, shortName(id))
      ),
    ];

    // ── Collection changes ───────────────────────────────────────────
    const currentCollectionIds = new Set(
      currentKnowledge.collections.map((c) => c.id)
    );
    const snapACollectionIds = new Set(snapA.collectionIds);
    const snapBCollectionIds = new Set(snapB.collectionIds);

    const collectionDiff = setDiff(snapACollectionIds, snapBCollectionIds);
    const collectionChanges: EntityChange[] = [
      ...collectionDiff.added.map((id) => {
        const col = currentKnowledge.collections.find((c) => c.id === id);
        return toEntityChange("added", id, col?.name ?? id);
      }),
      ...collectionDiff.removed.map((id) => toEntityChange("removed", id, id)),
    ];

    // ── Repository changes (derived from snapshot service IDs heuristic) ──
    // Snapshots don't store repository IDs separately — detect via knowledge model
    const repositoryChanges: EntityChange[] = [];
    // (Extend snapshot model to include repositoryIds for precise tracking)

    // ── External API changes ────────────────────────────────────────
    // Not stored in snapshot yet — detect from current knowledge
    // compared to what was previously in the feature graph
    const externalApiChanges: EntityChange[] = [];

    // ── Dependency changes ───────────────────────────────────────────
    // Compare relationship sets between snapshots using entity membership
    // A dependency "changed" if a kept entity's connections changed
    const dependencyChanges: DependencyChange[] = await this.detectDependencyChanges(
      currentKnowledge,
      snapA.featureIds,
      snapB.featureIds,
      snapA.serviceIds,
      snapB.serviceIds
    );

    // ── Classify breaking changes ────────────────────────────────────
    // Breaking = removed routes or removed collections
    const breakingChanges =
      routeChanges.filter((c) => c.operation === "removed").length +
      collectionChanges.filter((c) => c.operation === "removed").length;

    const allChanges = [
      ...featureChanges,
      ...routeChanges,
      ...serviceChanges,
      ...repositoryChanges,
      ...collectionChanges,
      ...externalApiChanges,
    ];

    const summary = {
      totalChanges: allChanges.length + dependencyChanges.length,
      breakingChanges,
      isBreaking: breakingChanges > 0,
      addedCount: allChanges.filter((c) => c.operation === "added").length,
      removedCount: allChanges.filter((c) => c.operation === "removed").length,
      modifiedCount: allChanges.filter((c) => c.operation === "modified").length,
    };

    return {
      projectId,
      fromVersion: snapA.documentationVersion,
      toVersion: snapB.documentationVersion,
      fromCommit,
      toCommit,
      generatedAt: new Date(),
      features: featureChanges,
      routes: routeChanges,
      services: serviceChanges,
      repositories: repositoryChanges,
      collections: collectionChanges,
      externalApis: externalApiChanges,
      dependencies: dependencyChanges,
      summary,
    };
  }

  // Detect dependency changes between snapshots using feature membership overlap
  private static async detectDependencyChanges(
    knowledge: ProjectKnowledge,
    snapAFeatures: string[],
    snapBFeatures: string[],
    snapAServices: string[],
    snapBServices: string[]
  ): Promise<DependencyChange[]> {
    const changes: DependencyChange[] = [];

    const snapAServiceSet = new Set(snapAServices);
    const snapBServiceSet = new Set(snapBServices);

    // For each relationship in the current graph, check if it's new
    // (both endpoints exist in B but at least one didn't in A)
    for (const rel of knowledge.relationships) {
      const sourceInA = snapAServiceSet.has(rel.sourceId) || snapAFeatures.includes(rel.sourceId);
      const targetInA = snapAServiceSet.has(rel.targetId) || snapAFeatures.includes(rel.targetId);
      const sourceInB = snapBServiceSet.has(rel.sourceId) || snapBFeatures.includes(rel.sourceId);
      const targetInB = snapBServiceSet.has(rel.targetId) || snapBFeatures.includes(rel.targetId);

      const wasPresent = sourceInA && targetInA;
      const isPresent = sourceInB && targetInB;

      if (!wasPresent && isPresent) {
        changes.push({
          operation: "added",
          source: shortName(rel.sourceId),
          target: shortName(rel.targetId),
          relationshipType: rel.relationshipType,
        });
      } else if (wasPresent && !isPresent) {
        changes.push({
          operation: "removed",
          source: shortName(rel.sourceId),
          target: shortName(rel.targetId),
          relationshipType: rel.relationshipType,
        });
      }
    }

    return changes;
  }

  // Compare latest two snapshots — most common call pattern
  static async detectLatest(projectId: string): Promise<ArchitectureChangeset | null> {
    const snapshots = await SnapshotRepository.listByProject(projectId, 2);
    if (snapshots.length < 2) return null;

    return this.detect(
      projectId,
      snapshots[1].commitHash, // older
      snapshots[0].commitHash  // newer
    );
  }
}