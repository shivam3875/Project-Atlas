export interface DatabaseDocumentation {
  collectionId: string;
  projectId: string;

  // ── Mechanical (zero AI) ──────────────────────────────────────────
  collectionName: string;
  fields: { name: string; type: string }[];
  referencedByRepositories: string[];
  referencedByServices: string[];
  featureId: string | null;

  // ── AI-generated (one call per collection) ──────────────────────────
  purpose: string;
  businessRole: string;
  commonOperations: string[];
  bestPractices: string[];

  markdown: string;
  generatedAt: Date;
}