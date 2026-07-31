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

export interface ArchitectureContext {
  projectName: string;
  totalFiles: number;
  features: ArchitectureFeatureSummary[];
  layers: ArchitectureLayer[];
  externalApis: { name: string; category: string; usedByFeatures: string[] }[];
  databases: { name: string; usedByFeatures: string[] }[];
  featureDependencyGraph: { source: string; target: string; relation: string }[];
}