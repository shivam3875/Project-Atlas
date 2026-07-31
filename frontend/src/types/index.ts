export interface Project {
  _id: string;
  name: string;
  repoUrl: string;
  status: string;
  createdAt: string;
  lastCommitHash?: string;
}

export interface ProjectDashboard {
  project: {
    id: string;
    name: string;
    repoUrl: string;
    status: string;
    createdAt: string;
  };
  stats: {
    totalFiles: number;
    analyzedFiles: number;
    totalFunctions: number;
    totalClasses: number;
    totalComponents: number;
    totalRoutes: number;
  };
  documentation: {
    totalDocs: number;
    functionDocs: number;
    fileDocs: number;
    functionCoverage: number;
    fileCoverage: number;
    generationStatus: string;
    lastGeneratedAt: string | null;
  };
  lastAnalysisTime: string;
  progress: GenerationProgress;
}

export interface GenerationProgress {
  jobId?: string;
  status: string;
  totalItems: number;
  processedItems: number;
  failedItems: number;
  progress: {
    functions: { completed: number; total: number; failed: number };
    files: { completed: number; total: number; failed: number };
    subsystems?: { completed: number; total: number; failed: number };
    modules?: { completed: number; total: number; failed: number };
    repository?: { completed: number; total: number; failed: number };
  };
  startedAt?: string;
  completedAt?: string;
}

export interface Feature {
  featureId: string;
  name: string;
  confidence: number;
  routes: string[];
  controllers: string[];
  services: string[];
  repositories: string[];
  components: string[];
  middleware: string[];
  collections: string[];
  externalApis: string[];
}

export interface ApiDoc {
  routeId: string;
  method: string;
  path: string;
  controller: string | null;
  handlerName: string;
  middleware: string[];
  purpose: string;
  authenticationRequired: boolean;
  featureId?: string;
}

export interface SearchResult {
  id: string;
  type: string;
  title: string;
  featureId: string | null;
  metadata: Record<string, any>;
}

export interface ImpactResult {
  changedEntityId: string;
  changedEntityType: string;
  affectedFiles: string[];
  affectedFeatures: { featureId: string; featureName: string }[];
  affectedRoutes: { method: string; path: string }[];
  affectedDocs: { type: string; referenceId: string; title: string }[];
  traversalDepth: number;
  totalAffected: number;
  summary?: string;
}

export interface Snapshot {
  _id: string;
  commitHash: string;
  branch: string;
  generatedAt: string;
  documentationVersion: number;
  featureCount: number;
  routeCount: number;
}



export interface ArchitectureFeatureSummary {
  id: string;
  name: string;
  routeCount: number;
  serviceCount: number;
  confidence: number;
}

export interface ArchitectureLayer {
  name: string; // "Controllers" | "Services" | "Repositories" | "Components" | "Middleware"
  count: number;
  examples: string[]; // a few representative entity names
}

export interface ArchitectureOverview {
  projectName: string;
  totalFiles: number;
  features: ArchitectureFeatureSummary[];
  layers: ArchitectureLayer[];
  externalApis: { name: string; category: string; usedByFeatures: string[] }[];
  databases: { name: string; usedByFeatures: string[] }[];
  featureDependencyGraph: { source: string; target: string; relation: string }[];
}


// export interface ArchitectureOverview {
//   projectName: string;
//   totalFiles: number;
//   features: { id: string; name: string; routeCount: number; serviceCount: number; confidence: number }[];
//   layers: { name: string; count: number; examples: string[] }[];
//   externalApis: { name: string; category: string; usedByFeatures: string[] }[];
//   databases: { name: string; usedByFeatures: string[] }[];
//   featureDependencyGraph: { source: string; target: string; relation: string }[];
// }