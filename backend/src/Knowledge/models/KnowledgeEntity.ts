export type EntityType =
  | "file" | "class" | "function" | "route" | "component"
  | "service" | "repository" | "middleware" | "collection" | "externalApi";

export interface StoredKnowledgeEntity {
  projectId: string;
  entityType: EntityType;
  entityId: string; // the original id field, e.g. "src/UserService.ts::UserService"
  data: Record<string, any>; // the actual entity payload (ServiceEntity, RouteEntity, etc.)
}