import { useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  AlertTriangle, Loader2, Zap, Route,
  Database, BookOpen, Files, ArrowRight,
} from "lucide-react";
import {
  ReactFlow, Background, Controls,
  useNodesState, useEdgesState, type Node, type Edge,
  Handle, Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";
import { analyzeImpact } from "../services/api";
import type { ImpactResult } from "../types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const RISK_CONFIG = {
  high:   { color: "#f38ba8", bg: "#f38ba811", label: "High Risk" },
  medium: { color: "#f9e2af", bg: "#f9e2af11", label: "Medium Risk" },
  low:    { color: "#a6e3a1", bg: "#a6e3a111", label: "Low Risk" },
};

const NODE_W = 200;
const NODE_H = 44;

// ── Custom node ──
const ImpactNode = ({ data }: { data: { label: string; type: string; isRoot: boolean } }) => {
  const colorMap: Record<string, string> = {
    root: "#cba6f7", feature: "#a6e3a1", route: "#89dceb",
    collection: "#f38ba8", file: "#89b4fa", doc: "#f9e2af",
  };
  const color = colorMap[data.type] ?? "#6c7086";
  return (
    <div
      style={{
        padding: "8px 14px",
        borderRadius: 10,
        border: `1.5px solid ${data.isRoot ? "#cba6f7" : `${color}55`}`,
        background: data.isRoot ? "#cba6f722" : "#1e1e2e",
        color: "#cdd6f4",
        fontFamily: "monospace",
        fontSize: 12,
        minWidth: 160,
        boxShadow: data.isRoot ? "0 0 12px #cba6f733" : "none",
      }}
    >
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div style={{ color, fontWeight: 700, fontSize: 10, marginBottom: 2, textTransform: "uppercase" }}>
        {data.type}
      </div>
      <div>{data.label}</div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const nodeTypes = { impactNode: ImpactNode };

const buildImpactGraph = (
  entityId: string,
  result: ImpactResult
): { nodes: Node[]; edges: Edge[] } => {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 50, ranksep: 100 });

  const rawNodes: { id: string; label: string; type: string; isRoot: boolean }[] = [];
  const rawEdges: { id: string; source: string; target: string; label: string }[] = [];

  // Root node
  const rootId = entityId;
  rawNodes.push({
    id: rootId,
    label: entityId.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? entityId,
    type: "root",
    isRoot: true,
  });
  g.setNode(rootId, { width: NODE_W, height: NODE_H });

  // Affected features
  result.affectedFeatures.forEach((f) => {
    rawNodes.push({ id: f.featureId, label: f.featureName, type: "feature", isRoot: false });
    rawEdges.push({ id: `r-${f.featureId}`, source: rootId, target: f.featureId, label: "affects" });
    g.setNode(f.featureId, { width: NODE_W, height: NODE_H });
    g.setEdge(rootId, f.featureId);
  });

  // Affected routes (attach to their feature if matched)
  result.affectedRoutes.forEach((r, i) => {
    const routeId = `route-${i}`;
    rawNodes.push({ id: routeId, label: `${r.method} ${r.path}`, type: "route", isRoot: false });
    const parentFeature = result.affectedFeatures[0]?.featureId ?? rootId;
    rawEdges.push({ id: `route-e-${i}`, source: parentFeature, target: routeId, label: "" });
    g.setNode(routeId, { width: NODE_W, height: NODE_H });
    g.setEdge(parentFeature, routeId);
  });

  // Affected docs
  result.affectedDocs.slice(0, 4).forEach((d, i) => {
    const docId = `doc-${i}`;
    rawNodes.push({ id: docId, label: d.title, type: "doc", isRoot: false });
    const parentFeature = result.affectedFeatures[0]?.featureId ?? rootId;
    rawEdges.push({ id: `doc-e-${i}`, source: parentFeature, target: docId, label: "" });
    g.setNode(docId, { width: NODE_W, height: NODE_H });
    g.setEdge(parentFeature, docId);
  });

  dagre.layout(g);

  const nodes: Node[] = rawNodes.map((n) => {
    const pos = g.node(n.id) ?? { x: 0, y: 0 };
    return {
      id: n.id,
      type: "impactNode",
      position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 },
      data: { label: n.label, type: n.type, isRoot: n.isRoot },
    };
  });

  const edges: Edge[] = rawEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    style: { stroke: "#313244", strokeWidth: 1.5 },
    animated: true,
  }));

  return { nodes, edges };
};

export const ImpactPage = () => {
  const { id } = useParams();
  const [entityId, setEntityId] = useState("");
  const [result, setResult] = useState<ImpactResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [view, setView] = useState<"list" | "graph">("list");

  const run = async () => {
    if (!id || !entityId.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await analyzeImpact(id, entityId.trim(), true);
      setResult(data);
      const { nodes: n, edges: e } = buildImpactGraph(entityId.trim(), data);
      setNodes(n);
      setEdges(e);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const risk = result
    ? result.totalAffected > 10 ? "high"
    : result.totalAffected > 3 ? "medium"
    : "low"
    : null;

  const riskCfg = risk ? RISK_CONFIG[risk] : null;

  const EXAMPLES = [
    "src/services/UserService.ts",
    "src/controllers/AuthController.ts",
    "src/repositories/OrderRepository.ts",
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden p-8 gap-6">

      {/* Header + input */}
      <div>
        <h1 className="text-white text-2xl font-semibold mb-1">Impact Analysis</h1>
        <p className="text-neutral-500 text-sm mb-5">
          Find out what changes if a file or entity is modified
        </p>

        <div className="flex gap-3">
          <div className="flex-1 flex items-center bg-neutral-900 border border-white/[0.08] focus-within:border-purple-500/50 rounded-2xl px-4 py-3 gap-3 transition-colors">
            <AlertTriangle size={15} className="text-neutral-500 flex-shrink-0" />
            <input
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && run()}
              placeholder="src/services/UserService.ts"
              className="flex-1 bg-transparent text-white text-[14px] outline-none placeholder:text-neutral-700 font-mono"
            />
          </div>
          <button
            onClick={run}
            disabled={loading || !entityId.trim()}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-medium rounded-2xl px-6 transition-colors"
          >
            {loading
              ? <Loader2 size={14} className="animate-spin" />
              : <AlertTriangle size={14} />}
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>

        {/* Example paths */}
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <span className="text-neutral-600 text-xs">Examples:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setEntityId(ex)}
              className="text-[11px] px-2.5 py-1 rounded-full border border-white/[0.06] text-neutral-500 hover:text-neutral-300 hover:border-white/20 font-mono transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-5 flex-1 min-h-0 overflow-auto">

          {/* Risk banner */}
          {riskCfg && (
            <div
              className="border rounded-2xl p-5 flex items-start justify-between"
              style={{ borderColor: `${riskCfg.color}33`, background: riskCfg.bg }}
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle size={16} style={{ color: riskCfg.color }} />
                  <span className="font-semibold text-sm" style={{ color: riskCfg.color }}>
                    {riskCfg.label} — {result.totalAffected} entities affected
                  </span>
                </div>
                {result.summary && (
                  // <p className="text-neutral-300 text-sm leading-6 max-w-2xl">{result.summary}</p>

                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            h1: ({ node, ...props }) => <h1 className="text-lg font-bold mb-2 mt-4 text-white" {...props} />,
                            h2: ({ node, ...props }) => <h2 className="text-base font-bold mb-2 mt-3 text-white" {...props} />,
                            h3: ({ node, ...props }) => <h3 className="text-sm font-bold mb-2 mt-2 text-white" {...props} />,
                            p: ({ node, ...props }) => <p className="mb-3 last:mb-0" {...props} />,
                            ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-3" {...props} />,
                            ol: ({ node, ...props }) => <ol className="list-decimal list-inside mb-3" {...props} />,
                            li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                            strong: ({ node, ...props }) => <strong className="font-semibold text-white" {...props} />,
                            table: ({ node, ...props }) => (
                              <div className="overflow-x-auto mb-3">
                                <table className="w-full text-left border-collapse border border-white/10" {...props} />
                              </div>
                            ),
                            th: ({ node, ...props }) => <th className="border border-white/10 bg-white/5 px-2 py-1 font-semibold" {...props} />,
                            td: ({ node, ...props }) => <td className="border border-white/10 px-2 py-1" {...props} />,
                            code: ({ node, inline, ...props }: any) => 
                              inline ? (
                                <code className="bg-white/10 text-purple-200 rounded px-1 py-0.5 text-[11px]" {...props} />
                              ) : (
                                <pre className="bg-black/40 p-2 rounded-lg mb-3 overflow-x-auto border border-white/[0.06]">
                                  <code className="text-neutral-300" {...props} />
                                </pre>
                              )
                          }}
                        >
                          {result.summary}
                        </ReactMarkdown>

                )}
                <p className="text-neutral-600 text-xs mt-2">
                  Graph traversal depth: {result.traversalDepth} hops from{" "}
                  <code className="text-neutral-400">{result.changedEntityType}</code>
                </p>
              </div>

              {/* Toggle view */}
              <div className="flex bg-neutral-950 border border-white/[0.06] rounded-xl p-1 gap-1 flex-shrink-0">
                <button
                  onClick={() => setView("list")}
                  className="text-xs px-3 py-1.5 rounded-lg transition-colors"
                  style={{
                    background: view === "list" ? "#1e1e2e" : "transparent",
                    color: view === "list" ? "#cdd6f4" : "#6c7086",
                  }}
                >
                  List
                </button>
                <button
                  onClick={() => setView("graph")}
                  className="text-xs px-3 py-1.5 rounded-lg transition-colors"
                  style={{
                    background: view === "graph" ? "#1e1e2e" : "transparent",
                    color: view === "graph" ? "#cdd6f4" : "#6c7086",
                  }}
                >
                  Graph
                </button>
              </div>
            </div>
          )}

          {view === "list" ? (
            <div className="grid grid-cols-2 gap-4">
              {/* Affected Features */}
              <ImpactCard
                title="Affected Features"
                icon={<Zap size={14} className="text-purple-400" />}
                count={result.affectedFeatures?.length}
                color="#cba6f7"
              >
                {result.affectedFeatures?.length === 0 ? (
                  <EmptySlot />
                ) : result.affectedFeatures?.map((f) => (
                  <ImpactRow
                    key={f.featureId}
                    label={f.featureName}
                    sub={f.featureId}
                    color="#cba6f7"
                  />
                ))}
              </ImpactCard>

              {/* Affected APIs */}
              <ImpactCard
                title="Affected APIs"
                icon={<Route size={14} className="text-cyan-400" />}
                count={result.affectedRoutes?.length}
                color="#89dceb"
              >
                {result.affectedRoutes?.length === 0 ? (
                  <EmptySlot />
                ) : result.affectedRoutes?.map((r, i) => (
                  <ImpactRow
                    key={i}
                    label={`${r.method} ${r.path}`}
                    color="#89dceb"
                    mono
                  />
                ))}
              </ImpactCard>

              {/* Affected Files */}
              <ImpactCard
                title="Affected Files"
                icon={<Files size={14} className="text-blue-400" />}
                count={result.affectedFiles?.length}
                color="#89b4fa"
              >
                {result.affectedFiles?.length === 0 ? (
                  <EmptySlot />
                ) : result.affectedFiles?.slice(0, 8).map((f) => (
                  <ImpactRow
                    key={f}
                    label={f.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? f}
                    sub={f}
                    color="#89b4fa"
                    mono
                  />
                ))}
                {result.affectedFiles?.length > 8 && (
                  <p className="text-neutral-600 text-xs mt-1">
                    +{result.affectedFiles?.length - 8} more files
                  </p>
                )}
              </ImpactCard>

              {/* Affected Documentation */}
              <ImpactCard
                title="Affected Documentation"
                icon={<BookOpen size={14} className="text-yellow-400" />}
                count={result.affectedDocs?.length}
                color="#f9e2af"
              >
                {result.affectedDocs?.length === 0 ? (
                  <EmptySlot />
                ) : result.affectedDocs?.map((d, i) => (
                  <ImpactRow
                    key={i}
                    label={d.title}
                    sub={d.type}
                    color="#f9e2af"
                  />
                ))}
              </ImpactCard>
            </div>
          ) : (
            /* Graph view */
            <div
              className="flex-1 rounded-2xl overflow-hidden border border-white/[0.06] min-h-[400px]"
              style={{ background: "#0d0d14" }}
            >
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                nodeTypes={nodeTypes}
                fitView
                style={{ background: "#0d0d14" }}
              >
                <Background color="#1e1e2e" gap={24} />
                <Controls style={{ background: "#1e1e2e", border: "1px solid #313244" }} />
              </ReactFlow>
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!result && !loading && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
          <div className="size-16 bg-neutral-900 rounded-2xl flex items-center justify-center">
            <AlertTriangle size={24} className="text-neutral-600" />
          </div>
          <div>
            <p className="text-neutral-400 text-sm font-medium">Enter a file path to analyze impact</p>
            <p className="text-neutral-600 text-xs mt-1 max-w-sm">
              The engine uses graph traversal to find every entity affected by a change — no guessing.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const ImpactCard = ({
  title, icon, count, color, children,
}: {
  title: string; icon: React.ReactNode; count: number;
  color: string; children: React.ReactNode;
}) => (
  <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-5 flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-white text-sm font-medium">{title}</span>
      </div>
      <span
        className="text-[11px] px-2 py-0.5 rounded-full font-medium"
        style={{ background: `${color}18`, color }}
      >
        {count}
      </span>
    </div>
    <div className="flex flex-col gap-2">{children}</div>
  </div>
);

const ImpactRow = ({
  label, sub, color, mono = false,
}: { label: string; sub?: string; color: string; mono?: boolean }) => (
  <div className="flex items-start gap-2">
    <div className="size-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: color }} />
    <div className="min-w-0">
      <p
        className={`text-sm text-neutral-200 truncate ${mono ? "font-mono text-xs" : ""}`}
      >
        {label}
      </p>
      {sub && <p className="text-neutral-600 text-[11px] truncate">{sub}</p>}
    </div>
  </div>
);

const EmptySlot = () => (
  <p className="text-neutral-700 text-xs">None affected</p>
);