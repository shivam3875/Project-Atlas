export type RelationshipType =
  | "IMPORTS"
  | "CALLS"
  | "USES"
  | "IMPLEMENTS"
  | "EXTENDS"
  | "QUERIES"
  | "ROUTES_TO"
  | "USES_COMPONENT"
  | "USES_MIDDLEWARE";

export interface Relationship {
  id: string; // `${sourceId}->${relationshipType}->${targetId}`
  sourceId: string;
  targetId: string;
  relationshipType: RelationshipType;
}