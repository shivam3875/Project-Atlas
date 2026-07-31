import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import { KeywordExpander } from "./KeywordExpander";
import type { SearchEntity, SearchEntityType } from "./models/SearchEntity";

export class SearchIndexBuilder {
  static async build(projectId: string): Promise<SearchEntity[]> {
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) throw new Error("No knowledge model found");

    const features = await FeatureGraphRepository.listFeatures(projectId);

    // Build entity → feature lookup once, reused across all entity types
    const entityToFeature = new Map<string, string>();
    for (const feature of features) {
      const all = [
        ...feature.routes, ...feature.controllers, ...feature.services,
        ...feature.repositories, ...feature.components, ...feature.middleware,
        ...feature.collections, ...feature.externalApis,
      ];
      for (const entityId of all) entityToFeature.set(entityId, feature.featureId);
    }

    // Build relationship lookup for 1-hop relatedEntities
    const relatedMap = new Map<string, Set<string>>();
    for (const rel of knowledge.relationships) {
      if (!relatedMap.has(rel.sourceId)) relatedMap.set(rel.sourceId, new Set());
      if (!relatedMap.has(rel.targetId)) relatedMap.set(rel.targetId, new Set());
      relatedMap.get(rel.sourceId)!.add(rel.targetId);
      relatedMap.get(rel.targetId)!.add(rel.sourceId);
    }

    const entities: SearchEntity[] = [];

    const buildEntry = (
      id: string,
      type: SearchEntityType,
      title: string,
      metadata: Record<string, any>
    ): SearchEntity => ({
      id,
      entityType: type,
      title,
      keywords: KeywordExpander.expand(title),
      featureId: entityToFeature.get(id) ?? null,
      relatedEntities: Array.from(relatedMap.get(id) ?? []),
      metadata,
    });

    // Features
    for (const feature of features) {
      entities.push(
        buildEntry(feature.featureId, "feature", feature.name, {
          confidence: feature.confidence,
        })
      );
    }

    // Routes
    for (const route of knowledge.routes) {
      entities.push(
        buildEntry(route.id, "route", `${route.method} ${route.path}`, {
          method: route.method,
          path: route.path,
          handlerName: route.handlerName,
        })
      );
    }

    // Controllers
    for (const cls of knowledge.classes) {
      if (!cls.name.toLowerCase().includes("controller")) continue;
      entities.push(
        buildEntry(cls.id, "controller", cls.name, { methods: cls.methods })
      );
    }

    // Services
    for (const service of knowledge.services) {
      entities.push(
        buildEntry(service.id, "service", service.name, {
          methods: service.methods,
        })
      );
    }

    // Repositories
    for (const repo of knowledge.repositories) {
      entities.push(
        buildEntry(repo.id, "repository", repo.name, {
          collectionsUsed: repo.collectionsUsed,
        })
      );
    }

    // Components
    for (const component of knowledge.components) {
      entities.push(
        buildEntry(component.id, "component", component.name, {
          props: component.props,
        })
      );
    }

    // Collections
    for (const collection of knowledge.collections) {
      entities.push(
        buildEntry(collection.id, "collection", collection.name, {
          fields: collection.fields,
        })
      );
    }

    // External APIs
    for (const api of knowledge.externalApis) {
      entities.push(
        buildEntry(api.id, "externalApi", api.name, {
          category: api.category,
        })
      );
    }

    return entities;
  }
}