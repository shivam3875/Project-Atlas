import { useState, useMemo } from "react";
// import type { ReactFlowNode } from "../utils/graphMapper";
import type { GraphNode, GraphEdge } from "../types/graph";

export type NodeTypeFilter =
  | "all"
  | "controller"
  | "service"
  | "repository"
  | "component"
  | "route"
  | "page"
  | "hook"
  | "unknown";

export const useGraphFilters = (
  nodes: GraphNode[],
  edges: GraphEdge[]
) => {
  const [activeFilter, setActiveFilter] = useState<NodeTypeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredNodes = useMemo(() => {
    let result = nodes;

    if (activeFilter !== "all") {
      result = result.filter((n) => n.type === activeFilter);
    }

    if (searchQuery.trim()) {
      result = result.filter((n) =>
        n.label.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return result;
  }, [nodes, activeFilter, searchQuery]);

  // Only keep edges where both source and target are in filtered nodes
  const filteredEdges = useMemo(() => {
    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    return edges.filter(
      (e) => nodeIds.has(e.source) && nodeIds.has(e.target)
    );
  }, [edges, filteredNodes]);

  // Count nodes per type for filter badges
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const node of nodes) {
      counts[node.type] = (counts[node.type] ?? 0) + 1;
    }
    return counts;
  }, [nodes]);

  return {
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    filteredNodes,
    filteredEdges,
    typeCounts,
  };
};