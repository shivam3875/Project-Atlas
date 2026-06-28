export interface RepositoryDocumentationContext {
  projectName: string;
  totalFiles: number;
  totalFunctions: number;
  totalClasses: number;
  modules: string[];
  moduleSummaries: string[];
  routes: { method: string; path: string }[];
  reactComponents: string[];
  technologies: string[];
  topLevelEdges: { source: string; target: string }[];
}