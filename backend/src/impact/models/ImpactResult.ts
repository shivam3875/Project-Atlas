export interface AffectedDoc {
  type: string;
  referenceId: string;
  title: string;
}

export interface ImpactResult {
  changedEntityId: string;
  changedEntityType: string;

  affectedFiles: string[];
  affectedFeatures: { featureId: string; featureName: string }[];
  affectedRoutes: { method: string; path: string }[];
  affectedDocs: AffectedDoc[];

  traversalDepth: number;
  totalAffected: number;
}