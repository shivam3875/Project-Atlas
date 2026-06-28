import { useState, useEffect } from "react";
import { getProjectGraph } from "../services/projectApi";
import type { GraphNode, GraphEdge } from "../types/graph";

interface UseDependencyGraphResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  loading: boolean;
  error: string | null;
}

export const useDependencyGraph = (projectId: string): UseDependencyGraphResult => {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    fetchGraph();
  }, [projectId]);

  const fetchGraph = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getProjectGraph(projectId);
      setNodes(data.nodes);
      setEdges(data.edges);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return { nodes, edges, loading, error };
};