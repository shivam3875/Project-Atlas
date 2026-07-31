import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { SnapshotRepository } from "./SnapshotRepository";
import { Types } from "mongoose";

export class SnapshotService {
  static async createSnapshot(
    projectId: string,
    commitHash: string,
    branch: string
  ): Promise<void> {
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) throw new Error("No knowledge model found");

    const features = await FeatureGraphRepository.listFeatures(projectId);

    const documentationVersion =
      await SnapshotRepository.getNextVersion(projectId);

    const latest = await SnapshotRepository.getLatest(projectId);
    const knowledgeGraphVersion = (latest?.knowledgeGraphVersion ?? 0) + 1;

    await SnapshotRepository.save({
      projectId: new Types.ObjectId(projectId),
      commitHash,
      branch,
      generatedAt: new Date(),
      documentationVersion,
      knowledgeGraphVersion,
      featureCount: features.length,
      routeCount: knowledge.routes.length,
      collectionCount: knowledge.collections.length,
      serviceCount: knowledge.services.length,
      featureIds: features.map((f) => f.featureId),
      routeIds: knowledge.routes.map((r) => r.id),
      collectionIds: knowledge.collections.map((c) => c.id),
      serviceIds: knowledge.services.map((s) => s.id),
    });

    console.log(
      `[Snapshot] v${documentationVersion} created for commit ${commitHash.slice(0, 7)} on ${branch}`
    );
  }
}