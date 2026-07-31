import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";
import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import type { FeatureDocumentationContext } from "../models/FeatureDocumentationContext";

export class FeatureContextBuilder {
  static async build(
    projectId: string,
    featureId: string
  ): Promise<FeatureDocumentationContext | null> {
    // Step 1: load the feature itself
    const features = await FeatureGraphRepository.listFeatures(projectId);
    const feature = features.find((f) => f.featureId === featureId);
    if (!feature) return null;

    // Step 2: load full knowledge model to resolve entity IDs into readable data
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) return null;

    // Step 3: resolve each entity ID array into the actual entity data
    const routes = knowledge.routes
      .filter((r) => feature.routes.includes(r.id))
      .map((r) => ({ method: r.method, path: r.path, handlerName: r.handlerName }));

    const controllers = knowledge.classes
      .filter((c) => feature.controllers.includes(c.id))
      .map((c) => ({ name: c.name, methods: c.methods }));

    const services = knowledge.services
      .filter((s) => feature.services.includes(s.id))
      .map((s) => ({ name: s.name, methods: s.methods }));

    const repositories = knowledge.repositories
      .filter((r) => feature.repositories.includes(r.id))
      .map((r) => ({
        name: r.name,
        methods: r.methods,
        collectionsUsed: r.collectionsUsed,
      }));

    const collections = knowledge.collections
      .filter((c) => feature.collections.includes(c.id))
      .map((c) => ({ name: c.name, fields: c.fields }));

    const middleware = knowledge.middleware
      .filter((m) => feature.middleware.includes(m.id))
      .map((m) => ({ name: m.name }));

    const components = knowledge.components
      .filter((c) => feature.components.includes(c.id))
      .map((c) => ({ name: c.name, props: c.props, hooksUsed: c.hooksUsed }));

    const externalApis = knowledge.externalApis
      .filter((a) => feature.externalApis.includes(a.id))
      .map((a) => ({ name: a.name, category: a.category }));

    // Step 4: resolve cross-feature relationships — both directions
    const allRelations = await FeatureGraphRepository.getFeatureRelations(projectId);
    const featureNameMap = new Map(features.map((f) => [f.featureId, f.name]));

    const dependencies = allRelations
      .filter((r) => r.sourceFeature === featureId)
      .map((r) => ({
        featureId: r.targetFeature,
        featureName: featureNameMap.get(r.targetFeature) ?? r.targetFeature,
        relation: r.relation,
        confidence: r.confidence,
      }));

    const dependents = allRelations
      .filter((r) => r.targetFeature === featureId)
      .map((r) => ({
        featureId: r.sourceFeature,
        featureName: featureNameMap.get(r.sourceFeature) ?? r.sourceFeature,
        relation: r.relation,
      }));

    return {
      feature: feature.name,
      featureId: feature.featureId,
      confidence: feature.confidence,
      routes,
      controllers,
      services,
      repositories,
      collections,
      middleware,
      components,
      externalApis,
      dependencies,
      dependents,
    };
  }
}