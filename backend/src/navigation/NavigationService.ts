import { KnowledgeQueryEngine } from "../query/KnowledgeQueryEngine";
import type { NavigationNode, NavigationResult } from "./models/NavigationNode";

export class NavigationService {
  private engine: KnowledgeQueryEngine;

  private constructor(engine: KnowledgeQueryEngine) {
    this.engine = engine;
  }

  static async for(projectId: string): Promise<NavigationService> {
    const engine = await KnowledgeQueryEngine.for(projectId);
    return new NavigationService(engine);
  }

  async navigate(entityId: string): Promise<NavigationResult | null> {
    const entity = this.resolveEntity(entityId);
    if (!entity) return null;

    const isFilePath = !entityId.includes("::");
    const filePath = isFilePath ? entityId : entityId.split("::")[0];

    // Collect everything related to this entity
    const routes = this.engine
      .getRoutesInFile(filePath)
      .map((r) => this.toNode("route", r.id, `${r.method} ${r.path}`, { method: r.method, path: r.path }));

    const functions = this.engine
      .getFunctionsInFile(filePath)
      .map((f) => this.toNode("function", f.id, f.name, { parameters: f.parameters, returnType: f.returnType }));

    const services = this.engine
      .getServicesInFile(filePath)
      .map((s) => this.toNode("service", s.id, s.name, { methods: s.methods }));

    const repositories = this.engine
      .getRepositoriesInFile(filePath)
      .map((r) => this.toNode("repository", r.id, r.name, { collectionsUsed: r.collectionsUsed }));

    const components = this.engine
      .getComponentsInFile(filePath)
      .map((c) => this.toNode("component", c.id, c.name, { props: c.props }));

    // Cross-entity relationships
    const outgoingIds = this.engine.getOutgoing(entityId).map((r) => r.targetId);
    const incomingIds = this.engine.getIncoming(entityId).map((r) => r.sourceId);

    const dependencies = outgoingIds
      .map((id) => this.resolveEntity(id))
      .filter((n): n is NavigationNode => !!n);

    const dependents = incomingIds
      .map((id) => this.resolveEntity(id))
      .filter((n): n is NavigationNode => !!n);

    // Features containing this entity
    const relatedFeatures = await this.engine.getFeaturesContaining(entityId);
    const featureNodes = relatedFeatures.map((f) =>
      this.toNode("feature", f.featureId, f.name, { confidence: f.confidence })
    );

    // Collections (from repositories used in same file)
    const knowledge = this.engine.getRawKnowledge();
    const reposInFile = this.engine.getRepositoriesInFile(filePath);
    const collectionNames = new Set(reposInFile.flatMap((r) => r.collectionsUsed));
    const collectionNodes = knowledge.collections
      .filter((c) => collectionNames.has(c.name))
      .map((c) => this.toNode("collection", c.id, c.name, { fields: c.fields }));

    return {
      entity,
      routes,
      functions,
      services,
      repositories,
      components,
      collections: collectionNodes,
      features: featureNodes,
      dependencies,
      dependents,
    };
  }

  private resolveEntity(entityId: string): NavigationNode | null {
    const knowledge = this.engine.getRawKnowledge();

    const file = this.engine.getFileById(entityId);
    if (file) return this.toNode("service", file.id, file.path, { fileType: file.fileType });

    const service = this.engine.getServiceById(entityId);
    if (service) return this.toNode("service", service.id, service.name, { methods: service.methods });

    const repo = this.engine.getRepositoryById(entityId);
    if (repo) return this.toNode("repository", repo.id, repo.name, {});

    const route = this.engine.getRouteById(entityId);
    if (route) return this.toNode("route", route.id, `${route.method} ${route.path}`, { method: route.method, path: route.path });

    const fn = this.engine.getFunctionById(entityId);
    if (fn) return this.toNode("function", fn.id, fn.name, { parameters: fn.parameters });

    const component = this.engine.getComponentById(entityId);
    if (component) return this.toNode("component", component.id, component.name, { props: component.props });

    const collection = this.engine.getCollectionById(entityId);
    if (collection) return this.toNode("collection", collection.id, collection.name, {});

    return null;
  }

  private toNode(
    type: NavigationNode["type"],
    id: string,
    title: string,
    metadata: Record<string, any>
  ): NavigationNode {
    return { id, type, title, metadata };
  }
}