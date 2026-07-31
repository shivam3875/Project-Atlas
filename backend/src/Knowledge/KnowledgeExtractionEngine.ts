import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../repositories/DependencyEdgeRepository";

import { FileExtractor } from "./extractors/FileExtractor";
import { ClassExtractor } from "./extractors/ClassExtractor";
import { FunctionExtractor } from "./extractors/FunctionExtractor";
import { RouteExtractor } from "./extractors/RouteExtractor";
import { ComponentExtractor } from "./extractors/ComponentExtractor";
import { ServiceExtractor } from "./extractors/ServiceExtractor";
import { RepositoryExtractor } from "./extractors/RepositoryExtractor";
import { MiddlewareExtractor } from "./extractors/MiddlewareExtractor";
import { CollectionExtractor } from "./extractors/CollectionExtractor";
import { ExternalApiExtractor } from "./extractors/ExternalApiExtractor";


import { EntityResolver } from "./resolution/EntityResolver";
import { RelationshipExtractor } from "./extractors/RelationshipExtractor";

import type { ProjectKnowledge } from "./models/ProjectKnowledge";

export class KnowledgeExtractionEngine {
  static async extract(projectId: string): Promise<ProjectKnowledge> {
    // Step 1: load raw AST results + dependency graph — no AI, no prompts
    const analyses = await FileAnalysisRepository.findByProject(projectId);
    const edges = await DependencyEdgeRepository.findByProject(projectId);

    // Step 2: run each extractor in dependency order
    // (later extractors need entities produced by earlier ones)
    const files = FileExtractor.extract(analyses);
    const classes = ClassExtractor.extract(analyses);
    const functions = FunctionExtractor.extract(analyses);
    const routes = RouteExtractor.extract(analyses);
    const components = ComponentExtractor.extract(analyses);
    const collections = CollectionExtractor.extract(analyses);
    const externalApis = ExternalApiExtractor.extract(analyses);

    const services = ServiceExtractor.extract(classes, files, edges);
    const repositories = RepositoryExtractor.extract(
      classes,
      files,
      collections
    );
    const middleware = MiddlewareExtractor.extract(functions, files, routes);

    // Step 3: cross-reference collections → usedByFiles
    // (CollectionExtractor leaves this empty; fill it here using repositories)
    for (const collection of collections) {
      collection.usedByFiles = repositories
        .filter((r) => r.collectionsUsed.includes(collection.name))
        .map((r) => r.filePath);
    }


    // Step 4: resolve duplicate entities across analyzers
    const { resolved: resolvedServices } = EntityResolver.resolve(services);
    const { resolved: resolvedRepositories } = EntityResolver.resolve(repositories);
    const { resolved: resolvedComponents } = EntityResolver.resolve(components);

    // Step 5: extract relationships between resolved entities
    const relationships = RelationshipExtractor.extract(
      edges,
      resolvedServices,
      resolvedRepositories,
      routes,
      resolvedComponents,
      middleware,
      classes,
      collections
    );


    // Step 4: assemble the unified Project Knowledge Model
    const knowledge: ProjectKnowledge = {
      projectId,
      generatedAt: new Date(),
      files,
      classes,
      functions,
      routes,
      components,
      services,
      repositories,
      middleware,
      collections,
      externalApis,
      relationships,
    };

    return knowledge;
  }
}