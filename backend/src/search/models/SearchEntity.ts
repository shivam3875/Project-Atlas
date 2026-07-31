export type SearchEntityType =
  | "feature" | "route" | "controller" | "service"
  | "repository" | "component" | "collection" | "externalApi";

export interface SearchEntity {
  id: string; // same id as the underlying knowledge entity
  entityType: SearchEntityType;
  title: string; // display name, e.g. "AuthService"
  keywords: string[]; // expanded searchable terms
  featureId: string | null; // which feature this belongs to, if any
  relatedEntities: string[]; // ids of directly connected entities (1-hop)
  metadata: Record<string, any>; // type-specific extras (e.g. route method+path, component props)
}