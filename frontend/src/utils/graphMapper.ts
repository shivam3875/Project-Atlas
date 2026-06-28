import dagre from "dagre";
import type { GraphNode, GraphEdge } from "../types/graph";

const NODE_WIDTH = 180;
const NODE_HEIGHT = 40;

export interface ReactFlowNode {
  id: string;
  position: { x: number; y: number };
  data: { label: string; type: string };
  type?: string;
}

export interface ReactFlowEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
}


export const mapGraphToReactFlow = (
  nodes: GraphNode[],
  edges: GraphEdge[],
//   onNodeClick: (nodeId: string) => void
): { flowNodes: ReactFlowNode[]; flowEdges: ReactFlowEdge[] } => {
  // Step 1: build dagre graph
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: "LR", // Left → Right (horizontal layout)
    nodesep: 60,   // vertical gap between nodes in same rank
    ranksep: 120,  // horizontal gap between ranks
    marginx: 40,
    marginy: 40,
  });

  // Step 2: register nodes + edges with dagre
  for (const node of nodes) {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  for (const edge of edges) {
    dagreGraph.setEdge(edge.source, edge.target);
  }

  // Step 3: run layout algorithm
  dagre.layout(dagreGraph);

  // Step 4: read positions back from dagre → build React Flow nodes
  const flowNodes: ReactFlowNode[] = nodes.map((node) => {
    const dagreNode = dagreGraph.node(node.id);
    return {
      id: node.id,
      position: {
        x: dagreNode.x - NODE_WIDTH / 2,
        y: dagreNode.y - NODE_HEIGHT / 2,
      },
      data: {
        label: node.label,
        type: node.type,
        // onNodeClick,  // passed into custom node via data
      },
      type: node.type in NODE_TYPES_MAP ? node.type : "unknown",
    };
  });

  // Step 5: build React Flow edges
  const flowEdges: ReactFlowEdge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    animated: true,
    type: 'smoothstep',
  }));

  return { flowNodes, flowEdges };
};

export const NODE_TYPES_MAP: Record<string, string> = {
  controller: "controller",
  service: "service",
  repository: "repository",
  route: "route",
  component: "component",
  page: "page",
  hook: "hook",
  unknown: "unknown",
};