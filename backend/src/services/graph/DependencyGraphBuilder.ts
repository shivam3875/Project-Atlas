import { DependencyEdgeRepository } from "../../repositories/DependencyEdgeRepository";
import type { DependencyEdge, GraphNode, GraphEdge, GraphData } from "../../types/graph";

const toLabel = (filePath: string): string => {
  const fileName = filePath.split("/").pop() || filePath;
  return fileName.replace(/\.(ts|tsx|js|jsx)$/, "");
};

const FOLDER_TYPE_MAP: Record<string, string> = {
  controllers: "controller",
  controller: "controller",
  services: "service",
  service: "service",
  repositories: "repository",
  repository: "repository",
  routes: "route",
  route: "route",
  components: "component",
  component: "component",
  pages: "page",
  page: "page",
  hooks: "hook",
  hook: "hook",
};

const inferTypeFromFolder = (filePath: string): string | null => {
  const segments = filePath.toLowerCase().split("/");
  for (const segment of segments) {
    if (FOLDER_TYPE_MAP[segment]) {
      return FOLDER_TYPE_MAP[segment];
    }
  }
  return null;
};

const SUFFIX_PATTERNS: Array<{ pattern: RegExp; type: string }> = [
  { pattern: /controller\.(ts|tsx|js|jsx)$/i, type: "controller" },
  { pattern: /service\.(ts|tsx|js|jsx)$/i, type: "service" },
  { pattern: /repository\.(ts|tsx|js|jsx)$/i, type: "repository" },
  { pattern: /routes?\.(ts|tsx|js|jsx)$/i, type: "route" },
  { pattern: /page\.(tsx|jsx)$/i, type: "page" },
];

const inferTypeFromFilename = (filePath: string): string | null => {
  const fileName = filePath.split("/").pop() || "";
  const baseName = fileName.replace(/\.(ts|tsx|js|jsx)$/, "");

  if (/^use[A-Z]/.test(baseName)) {
    return "hook";
  }

  for (const { pattern, type } of SUFFIX_PATTERNS) {
    if (pattern.test(fileName)) {
      return type;
    }
  }

  return null;
};

const inferNodeType = (filePath: string): string =>
  inferTypeFromFolder(filePath) ?? inferTypeFromFilename(filePath) ?? "unknown";

export const buildGraphFromEdges = (dependencyEdges: DependencyEdge[]): GraphData => {
  const nodes = new Map<string, GraphNode>();
  const edges = new Map<string, GraphEdge>();

  const addNode = (filePath: string) => {
    if (!nodes.has(filePath)) {
      nodes.set(filePath, {
        id: filePath,
        label: toLabel(filePath),
        type: inferNodeType(filePath),
      });
    }
  };

  for (const edge of dependencyEdges) {
    addNode(edge.source);
    addNode(edge.target);

    const edgeId = `${edge.source}->${edge.target}`;
    if (!edges.has(edgeId)) {
      edges.set(edgeId, {
        id: edgeId,
        source: edge.source,
        target: edge.target,
      });
    }
  }

  return {
    nodes: Array.from(nodes.values()),
    edges: Array.from(edges.values()),
  };
};

export const buildGraph = async (projectId: string): Promise<GraphData> => {
  const dependencyEdges = await DependencyEdgeRepository.findByProject(projectId);
  return buildGraphFromEdges(dependencyEdges);
};