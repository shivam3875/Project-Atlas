import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { Bot, ChevronRight, Send, ArrowDown } from "lucide-react";
import { getDashboard, askQuestion, getArchitecture } from "../services/api";
import { LoadingSkeleton } from "../components/shared/LoadingSkeleton";
import type { ProjectDashboard } from "../types";
import type {ArchitectureOverview} from "../services/api"

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const CATEGORY_COLOR: Record<string, string> = {
  payment: "#a6e3a1",
  cache: "#89b4fa",
  email: "#f9e2af",
  storage: "#fab387",
  auth: "#cba6f7",
  unknown: "#6c7086",
};

// Fixed top and bottom layers — always present regardless of repo
const FIXED_TOP = { label: "Client", desc: "Frontend / consumers", color: "#cba6f7" };
const FIXED_BOTTOM = { label: "Database", desc: "Persistent storage", color: "#f38ba8" };

// Map knowledge layer names → display colors
const LAYER_COLOR: Record<string, string> = {
  Controllers: "#89dceb",
  Services: "#a6e3a1",
  Repositories: "#fab387",
  Middleware: "#b4befe",
  "React Components": "#cba6f7",
};

export const ArchitecturePage = () => {
  const { id } = useParams();
  const [data, setData] = useState<ProjectDashboard | null>(null);
  const [arch, setArch] = useState<ArchitectureOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      getDashboard(id).catch(() => null),
      getArchitecture(id).catch(() => null),
    ]).then(([dashData, archData]) => {
      setData(dashData);
      setArch(archData);
      console.log("arcdat------>",archData);
    }).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (q?: string) => {
    const question = q ?? chatInput.trim();
    if (!question || !id) return;
    setChatInput("");
    setMessages((m) => [...m, { role: "user", content: question }]);
    setChatLoading(true);
    try {
      const { answer } = await askQuestion(id, question);
      setMessages((m) => [...m, { role: "assistant", content: answer }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Error: ${(err as Error).message}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) return <div className="p-8"><LoadingSkeleton rows={6} /></div>;

  const stats = data?.stats;

  // Build real layers: fixed top + detected middle layers + fixed bottom
  const middleLayers = (arch?.layers ?? [])
    .filter((l) => l.count > 0)
    .map((l) => ({
      label: l.name,
      desc: l.examples.slice(0, 2).join(", ") || l.name,
      color: LAYER_COLOR[l.name] ?? "#6c7086",
      count: l.count,
    }));

  const allLayers = [
    { label: FIXED_TOP.label, desc: FIXED_TOP.desc, color: FIXED_TOP.color, count: null },
    ...middleLayers,
    { label: FIXED_BOTTOM.label, desc: FIXED_BOTTOM.desc, color: FIXED_BOTTOM.color, count: null },
  ];

  // Detect tech stack from architecture data
  const archPatternValue = arch?.features?.some((f) => f.routeCount > 0)
    ? "Layered MVC"
    : "Modular";
  const dbValue = arch?.databases?.length
    ? arch.databases.map((d) => d.name).join(", ")
    : "MongoDB";
  const techStack = [
    { label: "Pattern",    value: archPatternValue },
    { label: "API Style",  value: arch?.features?.some((f) => f.routeCount > 0) ? "RESTful" : "N/A" },
    { label: "Database",   value: dbValue },
  ];

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Main workspace ── */}
      <div className="flex-1 overflow-auto p-8 flex flex-col gap-8">

        <div>
          <h1 className="text-white text-2xl font-semibold">Architecture</h1>
          <p className="text-neutral-500 text-sm mt-1">
            {arch?.projectName
              ? `${arch.projectName} — system structure and component relationships`
              : "System structure and component relationships"}
          </p>
        </div>

        {/* Architecture Overview — now derived from real data */}
        <Section title="Architecture Overview">
          <div className="grid grid-cols-3 gap-4">
            {techStack.map(({ label, value }) => (
              <div key={label} className="bg-neutral-950 border border-white/[0.06] rounded-xl p-4">
                <p className="text-neutral-500 text-xs mb-1">{label}</p>
                <p className="text-white text-sm font-medium">{value}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Layered Architecture — real counts from knowledge model */}
        <Section title="Layered Architecture">
          {allLayers.length <= 2 ? (
            <p className="text-neutral-600 text-sm text-center py-4">
              Run analysis to detect architectural layers
            </p>
          ) : (
            <div className="flex flex-col items-center gap-0 w-full max-w-sm mx-auto">
              {allLayers.map((layer, i) => (
                <div key={layer.label} className="flex flex-col items-center w-full">
                  <div
                    className="w-full rounded-xl px-5 py-3 border flex items-center justify-between"
                    style={{
                      borderColor: `${layer.color}33`,
                      background: `${layer.color}0d`,
                    }}
                  >
                    <span className="text-white text-sm font-medium">{layer.label}</span>
                    <span className="text-neutral-500 text-xs">
                      {layer.count !== null ? `${layer.count} detected · ` : ""}
                      {layer.desc}
                    </span>
                  </div>
                  {i < allLayers.length - 1 && (
                    <div className="flex flex-col items-center my-1">
                      <div className="w-px h-3 bg-neutral-700" />
                      <ArrowDown size={12} className="text-neutral-600" />
                      <div className="w-px h-3 bg-neutral-700" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Feature Relationships — real from FeatureGraphRepository */}
        <Section title="Feature Relationships">
          {!arch || arch.featureDependencyGraph.length === 0 ? (
            arch && arch.features.length > 0 ? (
              /* Features exist but no cross-dependencies — show them flat */
              <div className="flex items-center gap-2 flex-wrap">
                {arch.features.slice(0, 6).map((f) => (
                  <div
                    key={f.id}
                    className="bg-neutral-950 border border-white/[0.08] rounded-xl px-4 py-2.5"
                  >
                    <span className="text-white text-sm font-medium">{f.name}</span>
                    <span className="text-neutral-600 text-xs ml-2">
                      {f.routeCount} routes
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-neutral-600 text-sm text-center py-4">
                Generate docs to detect feature relationships
              </p>
            )
          ) : (
            <RealFeatureRelationshipDiagram
              graph={arch.featureDependencyGraph}
              features={arch.features}
            />
          )}
        </Section>

        {/* External Integrations — real from ExternalApiExtractor */}
        <Section title="External Integrations">
          {!arch || arch.externalApis.length === 0 ? (
            <p className="text-neutral-600 text-sm text-center py-4">
              No external APIs detected yet
            </p>
          ) : (
            <RealExternalIntegrations apis={arch.externalApis} />
          )}
        </Section>

        {/* Codebase Stats */}
        {stats && (
          <Section title="Codebase Stats">
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: "Total Files",  value: stats.totalFiles,      color: "#89b4fa" },
                { label: "Functions",    value: stats.totalFunctions,   color: "#cba6f7" },
                { label: "Routes",       value: stats.totalRoutes,      color: "#89dceb" },
                { label: "Components",   value: stats.totalComponents,  color: "#f9e2af" },
              ].map(({ label, value, color }) => (
                <div
                  key={label}
                  className="bg-neutral-950 border border-white/[0.06] rounded-xl p-4"
                >
                  <p className="text-neutral-500 text-xs mb-1">{label}</p>
                  <p className="text-2xl font-semibold" style={{ color }}>{value}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

      </div>

      {/* ── Right Panel — AI Summary (unchanged) ── */}
      <div className="w-80 border-l border-white/[0.06] flex flex-col flex-shrink-0 bg-neutral-950">
        <div className="h-12 border-b border-white/[0.06] flex items-center px-4 gap-2 flex-shrink-0">
          <Bot size={14} className="text-purple-400" />
          <span className="text-white text-sm font-medium">AI Summary</span>
        </div>

        {messages.length === 0 && (
          <div className="p-4 flex flex-col gap-2">
            <p className="text-neutral-600 text-xs mb-1">Ask about architecture:</p>
            {[
              "How does authentication work?",
              "What is the data flow for a typical request?",
              "Which features depend on MongoDB?",
              "How is JWT used in this project?",
            ].map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="text-left text-neutral-400 hover:text-neutral-200 text-[12px] bg-neutral-900 hover:border-white/20 border border-white/[0.06] rounded-xl px-3 py-2 transition-colors leading-5"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-auto p-4 flex flex-col gap-3 min-h-0">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className="text-[12px] leading-5 px-3 py-2 rounded-xl max-w-[90%]"
                style={{
                  background: msg.role === "user" ? "#7c3aed" : "#1e1e2e",
                  color: "#cdd6f4",
                  borderRadius: msg.role === "user"
                    ? "12px 12px 2px 12px"
                    : "12px 12px 12px 2px",
                }}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {chatLoading && (
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="size-1.5 bg-neutral-600 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-3 border-t border-white/[0.06] flex gap-2 flex-shrink-0">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Ask about architecture..."
            className="flex-1 bg-neutral-900 border border-white/[0.06] rounded-xl text-white text-[12px] px-3 py-2 outline-none placeholder:text-neutral-700"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!chatInput.trim() || chatLoading}
            className="size-8 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
          >
            <Send size={12} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── Layout sub-components (unchanged) ── */
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <h2 className="text-neutral-400 text-xs font-medium uppercase tracking-widest mb-4">
      {title}
    </h2>
    <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-5">
      {children}
    </div>
  </div>
);

/* ── Data-driven sub-components ── */
const RealFeatureRelationshipDiagram = ({
  graph,
  features,
}: {
  graph: { source: string; target: string; relation: string }[];
  features: { id: string; name: string }[];
}) => {
  const nameMap = new Map(features.map((f) => [f.id, f.name]));

  // Deduplicate displayed edges
  const seen = new Set<string>();
  const edges = graph.filter((e) => {
    const key = `${e.source}-${e.target}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);

  if (edges.length === 0) {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        {features.slice(0, 6).map((f) => (
          <div
            key={f.id}
            className="bg-neutral-950 border border-white/[0.08] rounded-xl px-4 py-2.5"
          >
            <span className="text-white text-sm font-medium">{f.name}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {edges.map((edge, i) => (
        <div key={i} className="flex items-center gap-2 flex-wrap">
          <div className="bg-neutral-950 border border-white/[0.08] rounded-xl px-4 py-2">
            <span className="text-white text-sm font-medium">
              {nameMap.get(edge.source) ?? edge.source}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-px w-4 bg-neutral-700" />
            <span className="text-neutral-600 text-[10px] uppercase">{edge.relation}</span>
            <div className="h-px w-4 bg-neutral-700" />
            <ChevronRight size={13} className="text-neutral-600 -ml-1" />
          </div>
          <div className="bg-neutral-950 border border-white/[0.08] rounded-xl px-4 py-2">
            <span className="text-white text-sm font-medium">
              {nameMap.get(edge.target) ?? edge.target}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};


const RealExternalIntegrations = ({
  apis,
}: {
  apis: { name: string; category: string; usedByFeatures: string[] }[];
}) => (
  <div className="flex flex-wrap gap-3">
    {apis.map(({ name, category, usedByFeatures }) => {
      const color = CATEGORY_COLOR[category] ?? "#6c7086";
      return (
        <div
          key={name}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border"
          style={{ borderColor: `${color}33`, background: `${color}0d` }}
          title={usedByFeatures.length ? `Used by: ${usedByFeatures.join(", ")}` : ""}
        >
          <span className="text-white text-sm font-medium capitalize">{name}</span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full capitalize"
            style={{ color, background: `${color}22` }}
          >
            {category}
          </span>
          {usedByFeatures.length > 0 && (
            <span className="text-neutral-600 text-[10px]">
              ({usedByFeatures.length})
            </span>
          )}
        </div>
      );
    })}
  </div>
);