import type { Relationship, RelationshipType } from "../models/Relationship";
import type { DependencyEdge } from "../../types/graph";
import type {
  ServiceEntity,
  RepositoryEntity,
  RouteEntity,
  ComponentEntity,
  MiddlewareEntity,
  ClassEntity,
  CollectionEntity,
} from "../models";

export class RelationshipExtractor {
  static extract(
    edges: DependencyEdge[],
    services: ServiceEntity[],
    repositories: RepositoryEntity[],
    routes: RouteEntity[],
    components: ComponentEntity[],
    middleware: MiddlewareEntity[],
    classes: ClassEntity[],
    collections: CollectionEntity[]
  ): Relationship[] {
    const relationships: Relationship[] = [];
    const add = (
      sourceId: string,
      targetId: string,
      type: RelationshipType
    ) => {
      relationships.push({
        id: `${sourceId}->${type}->${targetId}`,
        sourceId,
        targetId,
        relationshipType: type,
      });
    };

    // IMPORTS — directly from the dependency graph (file-level imports)
    for (const edge of edges) {
      add(edge.source, edge.target, "IMPORTS");
    }

    // ROUTES_TO — route → handler file
    for (const route of routes) {
      add(route.id, route.filePath, "ROUTES_TO");
    }

    // USES — service → repository (when a service file imports a repository file)
    const repoFilePaths = new Set(repositories.map((r) => r.filePath));
    for (const service of services) {
      for (const dep of service.dependsOn) {
        if (repoFilePaths.has(dep)) {
          add(service.id, dep, "USES");
        }
      }
    }

    // QUERIES — repository → collection
    for (const repo of repositories) {
      for (const collectionName of repo.collectionsUsed) {
        const collection = collections.find((c) => c.name === collectionName);
        if (collection) {
          add(repo.id, collection.id, "QUERIES");
        }
      }
    }

    // EXTENDS — class inheritance
    for (const cls of classes) {
      if (cls.extends) {
        // Best-effort match: find a class entity with this name
        const parent = classes.find((c) => c.name === cls.extends);
        if (parent) {
          add(cls.id, parent.id, "EXTENDS");
        }
      }
    }

    // USES_COMPONENT — page component → child component
    // (requires component-level import tracking — best-effort via file-level edges)
    const componentFilePaths = new Map(
      components.map((c) => [c.filePath, c])
    );
    for (const edge of edges) {
      const targetComponent = componentFilePaths.get(edge.target);
      const sourceComponent = componentFilePaths.get(edge.source);
      if (sourceComponent && targetComponent) {
        add(sourceComponent.id, targetComponent.id, "USES_COMPONENT");
      }
    }

    // USES_MIDDLEWARE — route → middleware (already tracked inverse in MiddlewareEntity)
    for (const mw of middleware) {
      for (const routeId of mw.usedByRoutes) {
        add(routeId, mw.id, "USES_MIDDLEWARE");
      }
    }

    return relationships;
  }
}