export interface DependencyEdge {
  source: string;
  target: string;
}

export interface DependencyEdge {
  source: string;
  target: string;
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}