import type { ProjectKnowledge } from "../../Knowledge/models";
import type { Feature } from "../models/Feature";
import type { FeatureMember, MembershipReason } from "../models/FeatureMember";
import type { FeatureRelation, FeatureRelationType } from "../models/FeatureRelation";
import type { FeatureGraph } from "../models/FeatureGraph";

interface ScoredCandidate {
  name: string;
  displayName: string;
  entityIds: Set<string>;
  totalScore: number;
}

export class FeatureGraphBuilder {
  static build(
    projectId: string,
    knowledge: ProjectKnowledge,
    validatedCandidates: ScoredCandidate[]
  ): FeatureGraph {
    const features: Feature[] = [];
    const members: FeatureMember[] = [];

    const routeIds = new Set(knowledge.routes.map((r) => r.id));
    const serviceIds = new Set(knowledge.services.map((s) => s.id));
    const repositoryIds = new Set(knowledge.repositories.map((r) => r.id));
    const componentIds = new Set(knowledge.components.map((c) => c.id));
    const middlewareIds = new Set(knowledge.middleware.map((m) => m.id));
    const collectionIds = new Set(knowledge.collections.map((c) => c.id));
    const externalApiIds = new Set(knowledge.externalApis.map((a) => a.id));
    const controllerIds = new Set(
      knowledge.classes
        .filter((c) => c.name.toLowerCase().includes("controller"))
        .map((c) => c.id)
    );

    for (const candidate of validatedCandidates) {
      const feature: Feature = {
        id: candidate.name,
        name: candidate.displayName,
        confidence: this.computeConfidence(candidate),
        routes: [],
        controllers: [],
        services: [],
        repositories: [],
        components: [],
        middleware: [],
        collections: [],
        externalApis: [],
      };

      for (const entityId of candidate.entityIds) {
        let type: FeatureMember["entityType"] | null = null;

        if (routeIds.has(entityId)) {
          feature.routes.push(entityId);
          type = "route";
        } else if (controllerIds.has(entityId)) {
          feature.controllers.push(entityId);
          type = "class";
        } else if (serviceIds.has(entityId)) {
          feature.services.push(entityId);
          type = "service";
        } else if (repositoryIds.has(entityId)) {
          feature.repositories.push(entityId);
          type = "repository";
        } else if (componentIds.has(entityId)) {
          feature.components.push(entityId);
          type = "component";
        } else if (middlewareIds.has(entityId)) {
          feature.middleware.push(entityId);
          type = "middleware";
        } else if (collectionIds.has(entityId)) {
          feature.collections.push(entityId);
          type = "collection";
        } else if (externalApiIds.has(entityId)) {
          feature.externalApis.push(entityId);
          type = "externalApi";
        }

        if (type) {
          members.push({
            featureId: feature.id,
            entityId,
            entityType: type,
            reason: "DEPENDENCY_CLUSTER" as MembershipReason, // simplified — see note below
            weight: 1,
          });
        }
      }

      features.push(feature);
    }

    const relations = this.buildFeatureRelations(features, knowledge);

    return {
      projectId,
      generatedAt: new Date(),
      features,
      members,
      relations,
    };
  }

  private static computeConfidence(candidate: ScoredCandidate): number {
    // Normalize score into 0–1 range — tune ceiling based on observed score distributions
    const SCORE_CEILING = 100;
    return Math.min(candidate.totalScore / SCORE_CEILING, 1);
  }

  // Infers feature-to-feature relationships by checking if any entity in
  // Feature A has a direct relationship to any entity in Feature B
  private static buildFeatureRelations(
    features: Feature[],
    knowledge: ProjectKnowledge
  ): FeatureRelation[] {
    const relations: FeatureRelation[] = [];

    const entityToFeature = new Map<string, string>();
    for (const feature of features) {
      const allEntities = [
        ...feature.routes, ...feature.controllers, ...feature.services,
        ...feature.repositories, ...feature.components, ...feature.middleware,
        ...feature.collections, ...feature.externalApis,
      ];
      for (const entityId of allEntities) {
        entityToFeature.set(entityId, feature.id);
      }
    }

    const crossFeatureEdges = new Map<string, { count: number; evidence: string[] }>();

    for (const rel of knowledge.relationships) {
      const sourceFeature = entityToFeature.get(rel.sourceId);
      const targetFeature = entityToFeature.get(rel.targetId);

      if (!sourceFeature || !targetFeature || sourceFeature === targetFeature) {
        continue; // skip intra-feature relationships — not interesting here
      }

      const key = `${sourceFeature}->${targetFeature}`;
      if (!crossFeatureEdges.has(key)) {
        crossFeatureEdges.set(key, { count: 0, evidence: [] });
      }
      const entry = crossFeatureEdges.get(key)!;
      entry.count++;
      entry.evidence.push(rel.id);
    }

    for (const [key, { count, evidence }] of crossFeatureEdges.entries()) {
      const [sourceFeature, targetFeature] = key.split("->");
      const relationType: FeatureRelationType =
        count >= 3 ? "DEPENDS_ON" : "USES";

      relations.push({
        id: `${sourceFeature}->${relationType}->${targetFeature}`,
        sourceFeature,
        targetFeature,
        relation: relationType,
        confidence: Math.min(count / 5, 1),
        evidence,
      });
    }

    return relations;
  }
}