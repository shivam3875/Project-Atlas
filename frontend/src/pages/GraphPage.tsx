import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "react-router-dom";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";
import {
  X, Search, Filter, Bot, Send,
  Route, Database, Zap, Box,
} from "lucide-react";
import { getGraph, analyzeImpact, askQuestion } from "../services/api";
import { EntityBadge } from "../components/shared/EntityBadge";

interface GraphNode {
  id: string;
  label: string;
  type: string;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

interface NavigationResult {
  entity: { id: string; type: string; title: string; metadata: Record<string, any> };
  routes: { id: string; type: string; title: string; metadata: Record<string, any> }[];
  services: { id: string; type: string; title: string; metadata: Record<string, any> }[];
  repositories: { id: string; type: string; title: string; metadata: Record<string, any> }[];
  collections: { id: string; type: string; title: string; metadata: Record<string, any> }[];
  dependencies: { id: string; type: string; title: string; metadata: Record<string, any> }[];
  dependents: { id: string; type: string; title: string; metadata: Record<string, any> }[];
  features: { id: string; type: string; title: string; metadata: Record<string, any> }[];
}

const NODE_WIDTH = 180;
const NODE_HEIGHT = 44;

const TYPE_COLOR: Record<string, string> = {
  controller: "#89b4fa",
  service: "#a6e3a1",
  repository: "#fab387",
  route: "#89dceb",
  component: "#cba6f7",
  page: "#cba6f7",
  hook: "#b4befe",
  unknown: "#6c7086",
};

// ── Custom node ──────────────────────────────────────────────────────
const CustomNode = ({
  data,
}: {
  data: { label: string; type: string; selected: boolean; dimmed: boolean };
}) => {
  const color = TYPE_COLOR[data.type] ?? "#6c7086";
  return (
    <div
      style={{
        padding: "8px 14px",
        borderRadius: 10,
        border: `1.5px solid ${data.selected ? color : data.dimmed ? "#313244" : `${color}55`}`,
        background: data.selected ? `${color}18` : data.dimmed ? "#0d0d14" : "#1e1e2e",
        color: data.dimmed ? "#45475a" : "#cdd6f4",
        fontFamily: "monospace",
        fontSize: 12,
        minWidth: 140,
        opacity: data.dimmed ? 0.4 : 1,
        transition: "all 0.15s",
        cursor: "pointer",
      }}
    >
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div style={{ color: data.selected ? color : `${color}cc`, fontWeight: 700, fontSize: 10, marginBottom: 2, textTransform: "uppercase" }}>
        {data.type}
      </div>
      <div>{data.label}</div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const nodeTypes = { custom: CustomNode };

const layoutGraph = (
  nodes: GraphNode[],
  edges: GraphEdge[]
): { flowNodes: Node[]; flowEdges: Edge[] } => {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 60, ranksep: 120 });

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));
  edges.forEach((e) => g.setEdge(e.source, e.target));

  dagre.layout(g);

  const flowNodes: Node[] = nodes.map((n) => {
    const pos = g.node(n.id);
    return {
      id: n.id,
      type: "custom",
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      data: { label: n.label, type: n.type, selected: false, dimmed: false },
    };
  });

  const flowEdges: Edge[] = edges.map((e) => ({
    id: e.id,
    source: e.source,
    type:"straight",
    target: e.target,
    style: { stroke: "#313244", strokeWidth: 1 },
    animated: false,
  }));

  return { flowNodes, flowEdges };
};

// ── Main component ────────────────────────────────────────────────────
export const GraphPage = () => {
  const { id } = useParams();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [rawNodes, setRawNodes] = useState<GraphNode[]>([]);
  const [loading, setLoading] = useState(true);

  // Controls
  const [showControls, setShowControls] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Right panel
  const [panelData, setPanelData] = useState<NavigationResult | null>(null);
  const [panelLoading, setPanelLoading] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // AI chat in panel
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    getGraph(id)
      .then((data: any) => {
        const gNodes: GraphNode[] = data?.nodes ?? [];
        const gEdges: GraphEdge[] = data?.edges ?? [];
        setRawNodes(gNodes);
        const { flowNodes, flowEdges } = layoutGraph(gNodes, gEdges);
        setNodes(flowNodes);
        setEdges(flowEdges);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Apply search + filter + highlight to nodes
  useEffect(() => {
    const q = search.toLowerCase();
    setNodes((nds) =>
      nds.map((n) => {
        const label = (n.data.label as string).toLowerCase();
        const type = n.data.type as string;
        
        const matchesSearch = q === "" || label.includes(q);
        const matchesFilter = filterType === "all" || type === filterType;
        const isHighlighted = highlightedId === n.id;
        
        let dimmed = false;
        if (highlightedId) {
          dimmed = !isHighlighted;
        } else if (q !== "" || filterType !== "all") {
          dimmed = !matchesSearch || !matchesFilter;
        }

        return {
          ...n,
          data: {
            ...n.data,
            selected: isHighlighted,
            dimmed,
          },
        };
      })
    );

    // Also highlight connected edges when a node is highlighted
    if (highlightedId) {
      setEdges((eds) =>
        eds.map((e) => ({
          ...e,
          style: {
            stroke:
              e.source === highlightedId || e.target === highlightedId
                ? "#cba6f7"
                : "#1e1e2e",
            strokeWidth:
              e.source === highlightedId || e.target === highlightedId ? 2 : 1,
          },
          animated: e.source === highlightedId || e.target === highlightedId,
        }))
      );
    } else {
      setEdges((eds) =>
        eds.map((e) => ({
          ...e,
          style: { stroke: "#313244", strokeWidth: 1 },
          animated: false,
        }))
      );
    }
  }, [search, filterType, highlightedId]);

  const handleNodeClick = useCallback(
    async (_: React.MouseEvent, node: Node) => {
      setSelectedNodeId(node.id);
      setHighlightedId(node.id);
      setPanelData(null);
      setChatMessages([]);
      if (!id) return;
      setPanelLoading(true);
      try {
        const res = await fetch(
          `http://localhost:5000/project/${id}/navigate?entityId=${encodeURIComponent(node.id)}` //12
        );
        const data = await res.json();
        setPanelData(data);
      } catch {
        setPanelData(null);
      } finally {
        setPanelLoading(false);
      }
    },
    [id]
  );

  const closePanel = () => {
    setSelectedNodeId(null);
    setHighlightedId(null);
    setPanelData(null);
    setChatMessages([]);
    setEdges((eds) =>
      eds.map((e) => ({ ...e, style: { stroke: "#313244", strokeWidth: 1 }, animated: false }))
    );
  };

  const sendChat = async (q?: string) => {
    const question = q ?? chatInput.trim();
    if (!question || !id) return;
    setChatInput("");
    setChatMessages((m) => [...m, { role: "user", content: question }]);
    setChatLoading(true);
    try {
      const contextualQ = panelData
        ? `About ${panelData.entity.title}: ${question}`
        : question;
      const { answer } = await askQuestion(id, contextualQ);
      setChatMessages((m) => [...m, { role: "assistant", content: answer }]);
    } catch (err) {
      setChatMessages((m) => [
        ...m,
        { role: "assistant", content: `Error: ${(err as Error).message}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const uniqueTypes = ["all", ...Array.from(new Set(rawNodes.map((n) => n.type)))];

  return (
    <div className="flex h-full overflow-hidden relative">

      {/* ── Controls overlay ── */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 max-w-xs">
        
        {/* Toggle Panel Button */}
        <button 
          onClick={() => setShowControls(!showControls)}
          className="bg-neutral-950 border border-white/[0.08] rounded-xl p-2 shadow-lg flex items-center justify-center w-9 h-9 text-neutral-500 hover:text-white transition-colors"
          title="Toggle Filters"
        >
          <Filter size={16} />
        </button>

        {showControls && (
          <>
            {/* Search */}
            <div className="bg-neutral-950 border border-white/[0.08] rounded-xl flex items-center gap-2 px-3 py-2 shadow-lg animate-in fade-in slide-in-from-top-2">
              <Search size={13} className="text-neutral-500 flex-shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search nodes..."
                className="bg-transparent text-white text-[13px] outline-none placeholder:text-neutral-700 w-48"
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={12} className="text-neutral-500 hover:text-neutral-300" />
                </button>
              )}
            </div>

            {/* Type filter */}
            <div className="bg-neutral-950 border border-white/[0.08] rounded-xl p-2 shadow-lg flex flex-wrap gap-1.5 animate-in fade-in slide-in-from-top-2">
              <Filter size={12} className="text-neutral-600 mt-0.5 mx-1" />
              {uniqueTypes.map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className="text-[11px] px-2 py-0.5 rounded-full transition-colors capitalize"
                  style={{
                    background: filterType === t
                      ? (TYPE_COLOR[t] ?? "#cba6f7") + "22"
                      : "transparent",
                    color: filterType === t
                      ? (TYPE_COLOR[t] ?? "#cba6f7")
                      : "#6c7086",
                    border: `1px solid ${filterType === t ? (TYPE_COLOR[t] ?? "#cba6f7") + "44" : "transparent"}`,
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Stats */}
            <div className="bg-neutral-950 border border-white/[0.06] rounded-xl px-3 py-2 shadow-lg animate-in fade-in slide-in-from-top-2">
              <span className="text-neutral-600 text-[11px]">
                {rawNodes.length} nodes · {edges.length} edges
              </span>
            </div>
          </>
        )}
      </div>

      {/* ── React Flow ── */}
      <div className="flex-1 h-full">
        {loading ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            Building dependency graph...
          </div>
        ) : nodes.length === 0 ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            No graph data. Run analysis first.
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.05}
            maxZoom={2}
            style={{ background: "#0d0d14" }}
          >
            <Background color="#1e1e2e" gap={24} />
          </ReactFlow>
        )}
      </div>

      {/* ── Right Panel ── */}
      {(selectedNodeId || panelLoading) && (
        <div className="w-80 border-l border-white/[0.06] flex flex-col flex-shrink-0 bg-neutral-950 overflow-hidden">

          {/* Panel header */}
          <div className="h-12 border-b border-white/[0.06] flex items-center justify-between px-1 flex-shrink-0">
            <div className="flex overflow-hidden items-center px-1 gap-2">
              {panelData && <EntityBadge type={panelData.entity.type} />}
              <span className="text-white text-sm font-medium truncate">
                {panelData?.entity.title ?? "Loading..."}
              </span>
            </div>
            <button onClick={closePanel}>
              <X size={14} className="text-neutral-500 cursor-pointer hover:text-neutral-300" />
            </button>
          </div>

          <div className="flex-1 overflow-auto">
            {panelLoading ? (
              <div className="p-4 flex flex-col gap-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-8 bg-neutral-900 rounded-xl" />
                ))}
              </div>
            ) : panelData ? (
              <div className="p-4 flex flex-col gap-4">

                {/* Type */}
                <PanelSection title="Type">
                  <EntityBadge type={panelData.entity.type} />
                </PanelSection>

                {/* Features */}
                {panelData.features.length > 0 && (
                  <PanelSection title="Feature" icon={<Zap size={12} className="text-purple-400" />}>
                    {panelData.features.map((f) => (
                      <span key={f.id} className="text-purple-300 text-sm">{f.title}</span>
                    ))}
                  </PanelSection>
                )}

                {/* Routes */}
                {panelData.routes.length > 0 && (
                  <PanelSection title="Routes" icon={<Route size={12} className="text-cyan-400" />}>
                    <div className="flex flex-col gap-1">
                      {panelData.routes.slice(0, 5).map((r) => (
                        <span key={r.id} className="text-neutral-300 text-xs font-mono">{r.title}</span>
                      ))}
                    </div>
                  </PanelSection>
                )}

                {/* Collections */}
                {panelData.collections.length > 0 && (
                  <PanelSection title="Collections" icon={<Database size={12} className="text-red-400" />}>
                    <div className="flex flex-col gap-1">
                      {panelData.collections.map((c) => (
                        <span key={c.id} className="text-neutral-300 text-xs">{c.title}</span>
                      ))}
                    </div>
                  </PanelSection>
                )}

                {/* Dependencies */}
                {panelData.dependencies.length > 0 && (
                  <PanelSection title="Depends on">
                    <div className="flex flex-col gap-1">
                      {panelData.dependencies.slice(0, 6).map((d) => (
                        <div key={d.id} className="flex items-center gap-2">
                          <div className="size-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                          <span className="text-neutral-300 text-xs truncate">
                            {d.title.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? d.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </PanelSection>
                )}

                {/* Dependents */}
                {panelData.dependents.length > 0 && (
                  <PanelSection title="Used by">
                    <div className="flex flex-col gap-1">
                      {panelData.dependents.slice(0, 6).map((d) => (
                        <div key={d.id} className="flex items-center gap-2">
                          <div className="size-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                          <span className="text-neutral-300 text-xs truncate">
                            {d.title.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? d.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </PanelSection>
                )}

                {/* AI Chat in panel */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Bot size={12} className="text-purple-400" />
                    <span className="text-neutral-500 text-[11px] uppercase tracking-widest">AI</span>
                  </div>

                  {chatMessages.length === 0 && (
                    <div className="flex flex-col gap-1.5">
                      {[
                        `What does ${panelData.entity.title} do?`,
                        `What depends on ${panelData.entity.title}?`,
                      ].map((q) => (
                        <button
                          key={q}
                          onClick={() => sendChat(q)}
                          className="text-left text-neutral-500 hover:text-neutral-300 text-[11px] bg-neutral-900 hover:border-white/20 border border-white/[0.06] rounded-lg px-2.5 py-1.5 transition-colors leading-5"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 max-h-40 overflow-auto mt-2">
                    {chatMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`text-[11px] leading-5 px-2.5 py-1.5 rounded-lg ${
                          msg.role === "user" ? "bg-purple-600 text-white self-end" : "bg-neutral-900 text-neutral-300 self-start"
                        } max-w-[90%]`}
                      >
                        {msg.content}
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="flex gap-1 pl-1">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="size-1 bg-neutral-600 rounded-full animate-bounce"
                            style={{ animationDelay: `${i * 0.15}s` }}
                          />
                        ))}
                      </div>
                    )}
                    <div ref={bottomRef} />
                  </div>

                  <div className="flex gap-1.5 mt-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendChat()}
                      placeholder="Ask..."
                      className="flex-1 bg-neutral-900 border border-white/[0.06] rounded-lg text-white text-[11px] px-2.5 py-1.5 outline-none placeholder:text-neutral-700"
                    />
                    <button
                      onClick={() => sendChat()}
                      disabled={!chatInput.trim() || chatLoading}
                      className="size-7 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-lg flex items-center justify-center"
                    >
                      <Send size={10} className="text-white" />
                    </button>
                  </div>
                </div>

              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

const PanelSection = ({
  title, icon, children,
}: { title: string; icon?: React.ReactNode; children: React.ReactNode }) => (
  <div>
    <div className="flex items-center gap-1.5 mb-1.5">
      {icon}
      <span className="text-neutral-500 text-[10px] uppercase tracking-widest">{title}</span>
    </div>
    <div className="bg-neutral-900 border border-white/[0.06] rounded-xl p-3">
      {children}
    </div>
  </div>
);