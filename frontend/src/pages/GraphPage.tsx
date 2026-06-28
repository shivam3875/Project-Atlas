
import { useState, useCallback, useEffect } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  useReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useDependencyGraph } from "../hooks/useDependencyGraph";
import { useGraphFilters } from "../hooks/useGraphFilters";
import { mapGraphToReactFlow } from "../utils/graphMapper";
import GraphToolbar from "../components/graph/GraphToolbar";
import NodeDetailPanel from "../components/graph/NodeDetailPanel";
import ControllerNode from "../components/graph/nodes/ControllerNode";
import ServiceNode from "../components/graph/nodes/ServiceNode";
import RepositoryNode from "../components/graph/nodes/RepositoryNode";
import RouteNode from "../components/graph/nodes/RouteNode";
import ComponentNode from "../components/graph/nodes/ComponentNode";
import UnknownNode from "../components/graph/nodes/UnknownNode";
import { useProjectId } from "../hooks/useProjectId";
import { Loader2, AlertCircle, Network } from "lucide-react";

const nodeTypes = {
  controller: ControllerNode,
  service: ServiceNode,
  repository: RepositoryNode,
  route: RouteNode,
  component: ComponentNode,
  page: ComponentNode,
  hook: ComponentNode,
  unknown: UnknownNode,
};

const GraphPageInner = () => {
  const projectId = useProjectId();

  const { nodes, edges, loading, error } = useDependencyGraph(projectId);
  const {
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    filteredNodes,
    filteredEdges,
    typeCounts,
  } = useGraphFilters(nodes, edges);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  
  const { fitView, setCenter } = useReactFlow();

  // When search finds exactly one result, zoom to it
  useEffect(() => {
    if (filteredNodes.length === 1 && searchQuery.trim()) {
      const node = filteredNodes[0];
      setTimeout(() => {
        setCenter(0, 0, { zoom: 1.5, duration: 600 });
        fitView({ nodes: [{ id: node.id }], duration: 600, padding: 0.5 });
      }, 100);
    }
  }, [filteredNodes, searchQuery, fitView, setCenter]);

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: any) => {
      setSelectedNodeId(node.id);
    },
    []
  );

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-zinc-50">
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Loading graph...</span>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex h-screen items-center justify-center bg-zinc-50">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="h-10 w-10 text-zinc-900" />
        <div>
          <h3 className="mb-1 text-lg font-semibold text-zinc-950">Something went wrong</h3>
          <p className="text-sm font-mono text-zinc-500">{error}</p>
        </div>
      </div>
    </div>
  );

  if (nodes.length === 0) return (
    <div className="flex h-screen flex-col items-center justify-center bg-zinc-50 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-zinc-200 bg-white shadow-sm">
        <Network className="h-8 w-8 text-zinc-400" />
      </div>
      <h3 className="mb-1 text-lg font-semibold text-zinc-950">No graph data</h3>
      <p className="max-w-sm text-sm text-zinc-500">No dependency graph found. Make sure you run the analysis first.</p>
    </div>
  );

  const { flowNodes, flowEdges } = mapGraphToReactFlow(
    filteredNodes,
    filteredEdges
  );

  return (
    <div className="relative h-screen w-full bg-neutral-950">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        fitView
        className="bg-neutral-950"
      >
        {/* Adjusted background dots to match the light theme */}
        <Background color="#d4d4d8" gap={20} size={2} />
        <Controls className="fill-zinc-900 shadow-sm" />
      </ReactFlow>

      <GraphToolbar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        typeCounts={typeCounts}
        totalNodes={nodes.length}
        visibleNodes={filteredNodes.length}
      />

      {/* Detail panel animation */}

      <div
        className={`
          absolute right-0 top-0 z-20 h-full w-full max-w-[400px]
          border-l border-zinc-200 bg-white shadow-xl
          transition-transform duration-300 ease-in-out
          ${selectedNodeId ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {selectedNodeId && (
          <NodeDetailPanel
            nodeId={selectedNodeId}
            projectId={projectId}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>
    </div>
  );
};

// Wrap with ReactFlowProvider — required for useReactFlow() hook
const GraphPage = () => (
  <ReactFlowProvider>
    <GraphPageInner />
  </ReactFlowProvider>
);

export default GraphPage;