export interface PRKnowledgeSnapshot {
  projectId: string;
  prNumber: number;
  branch: string;
  commitSha: string;
  changedFiles: {
    added: string[];
    modified: string[];
    removed: string[];
  };
  createdAt: Date;
}

export interface PRImpactResult {
  changedFeatures: { featureId: string; featureName: string }[];
  changedRoutes: { method: string; path: string }[];
  changedCollections: string[];
  affectedFeatures: { featureId: string; featureName: string }[];
  riskLevel: "low" | "medium" | "high";
}

export interface PRSummary {
  projectId: string;
  prNumber: number;
  title: string;
  author: string;
  sourceBranch: string;
  targetBranch: string;
  impact: PRImpactResult;
  markdown: string;
  generatedAt: Date;
}