// A section is a structured, independently renderable unit — markdown rendering
// reads sections[] rather than reconstructing structure from a single blob
export interface DocumentationSection {
  title: string;
  content: string;
}

export interface EntryPoint {
  type: "route" | "component"; // how a user/system enters this feature
  label: string; // e.g. "POST /login" or "LoginPage"
  entityId: string;
}

export interface DatabaseUsage {
  collectionName: string;
  entityId: string;
  usedBy: string[]; // repository entityIds that query this collection
}

export interface DependencyReference {
  featureId: string;
  featureName: string;
  relation: string; // "USES" | "DEPENDS_ON" | etc — mirrors FeatureRelationType
}

export interface FeatureDocumentation {
  featureId: string;
  projectId: string;

  // Structured knowledge — the source of truth
  title: string;
  summary: string; // one-line description
  overview: string; // 2-3 sentence expanded description
  responsibilities: string[]; // bullet list of what this feature does
  entryPoints: EntryPoint[];
  routes: string[]; // route entityIds
  database: DatabaseUsage[];
  dependencies: DependencyReference[];
  internalFlow: DocumentationSection[]; // step-by-step flow, possibly multiple flows
  extensionGuide: string; // "how to add to this feature"

  // Generic extensibility — sections not covered by named fields above
  sections: DocumentationSection[];

  // Rendered output — derived from everything above, regenerated on demand
  markdown: string;

  generatedAt: Date;
}