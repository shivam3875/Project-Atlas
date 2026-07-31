export type NavigationNodeType =
  | "feature" | "controller" | "service" | "repository"
  | "function" | "route" | "component" | "collection" | "externalApi";

export interface NavigationNode {
  id: string;
  type: NavigationNodeType;
  title: string;
  metadata: Record<string, any>;
}

export interface NavigationResult {
  entity: NavigationNode;
  routes: NavigationNode[];
  functions: NavigationNode[];
  services: NavigationNode[];
  repositories: NavigationNode[];
  components: NavigationNode[];
  collections: NavigationNode[];
  features: NavigationNode[];
  dependencies: NavigationNode[];
  dependents: NavigationNode[];
}