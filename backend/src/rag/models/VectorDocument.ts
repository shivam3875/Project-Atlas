export type VectorDocType = "feature" | "architecture" | "api" | "database";

export interface VectorDocument {
  id: string; // unique across project, e.g. `${projectId}:feature:authentication`
  type: VectorDocType;
  feature: string | null; // feature name this doc belongs to, if applicable
  content: string; // the text that was embedded
  metadata: Record<string, any>;
}