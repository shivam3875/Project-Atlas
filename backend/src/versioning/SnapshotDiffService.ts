import { SnapshotRepository } from "./SnapshotRepository";
import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import type { IDocumentationSnapshot } from "../models/DocumentationSnapshot";

export interface SnapshotDiff {
  from: { commitHash: string; version: number; generatedAt: Date };
  to: { commitHash: string; version: number; generatedAt: Date };

  newFeatures: string[];
  removedFeatures: string[];
  modifiedFeatures: string[]; // present in both but entity membership changed

  newRoutes: string[];
  removedRoutes: string[];

  newCollections: string[];
  removedCollections: string[];

  newServices: string[];
  removedServices: string[];

  summary: {
    totalChanges: number;
    breakingChanges: number; // removed APIs or collections = potentially breaking
    isBreaking: boolean;
  };
}

export class SnapshotDiffService {
  static async compare(
    projectId: string,
    commitHashA: string,
    commitHashB: string
  ): Promise<SnapshotDiff> {
    const [snapA, snapB] = await Promise.all([
      SnapshotRepository.getByCommit(projectId, commitHashA),
      SnapshotRepository.getByCommit(projectId, commitHashB),
    ]);

    if (!snapA) throw new Error(`Snapshot not found for commit: ${commitHashA}`);
    if (!snapB) throw new Error(`Snapshot not found for commit: ${commitHashB}`);

    const newFeatures = this.diff(snapA.featureIds, snapB.featureIds).added;
    const removedFeatures = this.diff(snapA.featureIds, snapB.featureIds).removed;
    const modifiedFeatures = await this.detectModifiedFeatures(
      projectId, snapA, snapB
    );

    const { added: newRoutes, removed: removedRoutes } = this.diff(
      snapA.routeIds, snapB.routeIds
    );
    const { added: newCollections, removed: removedCollections } = this.diff(
      snapA.collectionIds, snapB.collectionIds
    );
    const { added: newServices, removed: removedServices } = this.diff(
      snapA.serviceIds, snapB.serviceIds
    );

    const breakingChanges = removedRoutes.length + removedCollections.length;
    const totalChanges =
      newFeatures.length + removedFeatures.length + modifiedFeatures.length +
      newRoutes.length + removedRoutes.length +
      newCollections.length + removedCollections.length +
      newServices.length + removedServices.length;

    return {
      from: {
        commitHash: snapA.commitHash,
        version: snapA.documentationVersion,
        generatedAt: snapA.generatedAt,
      },
      to: {
        commitHash: snapB.commitHash,
        version: snapB.documentationVersion,
        generatedAt: snapB.generatedAt,
      },
      newFeatures,
      removedFeatures,
      modifiedFeatures,
      newRoutes,
      removedRoutes,
      newCollections,
      removedCollections,
      newServices,
      removedServices,
      summary: {
        totalChanges,
        breakingChanges,
        isBreaking: breakingChanges > 0,
      },
    };
  }

  // Compare latest two snapshots — most common use case
  static async compareLatest(projectId: string): Promise<SnapshotDiff | null> {
    const history = await SnapshotRepository.listByProject(projectId, 2);
    if (history.length < 2) return null;

    return this.compare(
      projectId,
      history[1].commitHash, // older
      history[0].commitHash  // newer
    );
  }

  // Pure set diff — returns what was added and removed going from A to B
  private static diff(
    idsA: string[],
    idsB: string[]
  ): { added: string[]; removed: string[] } {
    const setA = new Set(idsA);
    const setB = new Set(idsB);

    return {
      added: idsB.filter((id) => !setA.has(id)),
      removed: idsA.filter((id) => !setB.has(id)),
    };
  }

  // Features that exist in both snapshots but whose entity membership changed
  // (i.e. routes/services added or removed from an existing feature)
  private static async detectModifiedFeatures(
    projectId: string,
    snapA: IDocumentationSnapshot,
    snapB: IDocumentationSnapshot
  ): Promise<string[]> {
    const sharedFeatureIds = snapA.featureIds.filter((id) =>
      snapB.featureIds.includes(id)
    );

    if (sharedFeatureIds.length === 0) return [];

    // Load full feature data at snapshot B (current state)
    const featuresB = await FeatureGraphRepository.listFeatures(projectId);
    const featureBMap = new Map(featuresB.map((f) => [f.featureId, f]));

    // We don't store full feature membership in snapshots (too large) —
    // instead we detect "modified" via count heuristics:
    // if the total route/service count changed between snapshots,
    // at least one shared feature must have changed.
    // This is intentionally approximate — Step 17 (Architecture Change Detection)
    // does deep per-feature diffing with two full knowledge snapshots.
    const modified: string[] = [];

    const routeDelta = snapB.routeIds.length - snapA.routeIds.length;
    const serviceDelta = snapB.serviceIds.length - snapA.serviceIds.length;

    if (routeDelta !== 0 || serviceDelta !== 0) {
      // Return shared features that own changed routes/services
      const changedRouteIds = new Set([
        ...this.diff(snapA.routeIds, snapB.routeIds).added,
        ...this.diff(snapA.routeIds, snapB.routeIds).removed,
      ]);

      for (const featureId of sharedFeatureIds) {
        const featureB = featureBMap.get(featureId);
        if (!featureB) continue;

        const ownsChangedRoute = featureB.routes.some((r) =>
          changedRouteIds.has(r)
        );
        if (ownsChangedRoute) modified.push(featureId);
      }
    }

    return modified;
  }
}