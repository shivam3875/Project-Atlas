import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";

export interface DatabaseMechanicalContext {
  collectionName: string;
  fields: { name: string; type: string }[];
  referencedByRepositories: string[];
  referencedByServices: string[];
  featureId: string | null;
  featureName: string | null;
}

export class DatabaseContextBuilder {
  static async buildMechanical(
    projectId: string,
    collectionId: string
  ): Promise<DatabaseMechanicalContext | null> {
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) return null;

    const collection = knowledge.collections.find((c) => c.id === collectionId);
    if (!collection) return null;

    // Repositories whose collectionsUsed list includes this collection
    const referencedByRepositories = knowledge.repositories
      .filter((r) => r.collectionsUsed.includes(collection.name))
      .map((r) => r.name);

    // Services that depend on those repositories (via QUERIES → repository → service chain)
    const repoFilePaths = knowledge.repositories
      .filter((r) => r.collectionsUsed.includes(collection.name))
      .map((r) => r.filePath);

    const referencedByServices = knowledge.services
      .filter((s) => s.dependsOn.some((dep) => repoFilePaths.includes(dep)))
      .map((s) => s.name);

    const features = await FeatureGraphRepository.listFeatures(projectId);
    const parentFeature = features.find((f) =>
      f.collections.includes(collection.id)
    );

    return {
      collectionName: collection.name,
      fields: collection.fields,
      referencedByRepositories,
      referencedByServices,
      featureId: parentFeature?.featureId ?? null,
      featureName: parentFeature?.name ?? null,
    };
  }
}