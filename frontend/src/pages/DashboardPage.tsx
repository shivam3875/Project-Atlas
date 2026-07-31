import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Files, FunctionSquare, Route, Blocks,
  Zap, Database, GitBranch, ArrowRight,
  Bot, Search, Network, Loader2,
} from "lucide-react";
import { getDashboard, generateDocs, analyzeProject } from "../services/api";
import type { ProjectDashboard } from "../types";

const STATUS_COLOR: Record<string, string> = {
  completed: "#a6e3a1", analyzing: "#89b4fa",
  cloning: "#fab387", scanning: "#fab387",
  ready: "#89dceb", failed: "#f38ba8", pending: "#6c7086",
};

const TECH_BADGES = ["TypeScript", "Node.js", "React", "MongoDB", "Express"];

export const DashboardPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ProjectDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (!id) return;
    getDashboard(id).then(setData).finally(() => setLoading(false));
  }, [id]);

  const handleAnalyze = async () => {
    if (!id) return;
    setAnalyzing(true);
    try {
      await analyzeProject(id);
      const fresh = await getDashboard(id);
      setData(fresh);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col gap-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-neutral-900 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8">
        <p className="text-red-400 text-sm">Failed to load dashboard.</p>
        <button
          onClick={handleAnalyze}
          className="mt-4 bg-purple-600 text-white text-sm px-4 py-2 rounded-xl"
        >
          Run Analysis
        </button>
      </div>
    );
  }

  const { project, stats, documentation } = data;
  const fnCoverage = stats.totalFunctions > 0
    ? Math.round((documentation.functionDocs / stats.totalFunctions) * 100)
    : 0;

  const quickMetrics = [
    { label: "Features", value: "—", icon: Zap, color: "#cba6f7" },
    { label: "APIs", value: stats.totalRoutes, icon: Route, color: "#89dceb" },
    { label: "Components", value: stats.totalComponents, icon: Blocks, color: "#f9e2af" },
    { label: "Services", value: "—", icon: Database, color: "#fab387" },
    { label: "Functions", value: stats.totalFunctions, icon: FunctionSquare, color: "#a6e3a1" },
    { label: "Files", value: stats.totalFiles, icon: Files, color: "#89b4fa" },
    { label: "Classes", value: stats.totalClasses, icon: Zap, color: "#b4befe" },
    { label: "Doc Coverage", value: `${fnCoverage}%`, icon: Database, color: "#f38ba8" },
  ];

  return (
    <div className="p-8 flex flex-col gap-8 max-w-[1200px] mx-auto">

      {/* ── Repository Summary ── */}
      <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-white text-2xl font-semibold tracking-tight">
                {project.name}
              </h1>
              <span
                className="text-[11px] font-medium px-2.5 py-1 rounded-full"
                style={{
                  background: `${STATUS_COLOR[project.status] ?? "#6c7086"}22`,
                  color: STATUS_COLOR[project.status] ?? "#6c7086",
                }}
              >
                {project.status}
              </span>
            </div>
            <p className="text-neutral-500 text-sm">{project.repoUrl}</p>
          </div>

          {/* Analyze CTA if not analyzed */}
          {project.status === "pending" && (
            <button
              onClick={handleAnalyze}
              disabled={analyzing}
              className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-sm px-4 py-2 rounded-xl transition-colors"
            >
              {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              {analyzing ? "Analyzing..." : "Run Analysis"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 mt-5">
          <div className="flex items-center gap-2 text-neutral-400 text-xs">
            <GitBranch size={12} />
            <span>main</span>
          </div>
          <div className="text-neutral-700 text-xs">·</div>
          <div className="text-neutral-500 text-xs">
            Created {new Date(project.createdAt).toLocaleDateString()}
          </div>
          {documentation.lastGeneratedAt && (
            <>
              <div className="text-neutral-700 text-xs">·</div>
              <div className="text-neutral-500 text-xs">
                Docs {new Date(documentation.lastGeneratedAt).toLocaleDateString()}
              </div>
            </>
          )}
        </div>

        {/* Tech Stack */}
        <div className="flex items-center gap-2 mt-5">
          <span className="text-neutral-600 text-xs">Tech Stack</span>
          <div className="flex gap-2 flex-wrap">
            {TECH_BADGES.map((t) => (
              <span
                key={t}
                className="text-[11px] px-2 py-0.5 rounded-full border border-white/[0.08] text-neutral-400"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Quick Metrics ── */}
      <div>
        <h2 className="text-white text-sm font-medium mb-3">Quick Metrics</h2>
        <div className="grid grid-cols-4 xl:grid-cols-8 gap-3">
          {quickMetrics.map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="bg-neutral-900 border border-white/[0.06] rounded-xl p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 text-[11px]">{label}</span>
                <Icon size={12} style={{ color }} />
              </div>
              <span className="text-white text-xl font-semibold">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Doc Coverage bar ── */}
      <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white text-sm font-medium">Documentation Coverage</h2>
          <span
            className="text-[11px] px-2.5 py-1 rounded-full"
            style={{
              background: documentation.generationStatus === "COMPLETED"
                ? "#a6e3a122" : "#89b4fa22",
              color: documentation.generationStatus === "COMPLETED"
                ? "#a6e3a1" : "#89b4fa",
            }}
          >
            {documentation.generationStatus || "Not started"}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <CoverageBar
            label="Function Docs"
            value={documentation.functionDocs}
            total={stats.totalFunctions}
            color="#cba6f7"
          />
          <CoverageBar
            label="File Docs"
            value={documentation.fileDocs}
            total={stats.analyzedFiles}
            color="#89b4fa"
          />
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div>
        <h2 className="text-white text-sm font-medium mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Open Graph", desc: "Visualize dependencies", icon: Network, path: "/graph", color: "#89b4fa" },
            { label: "AI Chat", desc: "Ask about codebase", icon: Bot, path: "/ai", color: "#a6e3a1" },
            { label: "Search", desc: "Find any entity", icon: Search, path: "/search", color: "#f9e2af" },
            { label: "Architecture", desc: "System overview", icon: GitBranch, path: "/architecture", color: "#cba6f7" },
          ].map(({ label, desc, icon: Icon, path, color }) => (
            <button
              key={label}
              onClick={() => navigate(`/project/${id}${path}`)}
              className="bg-neutral-900 hover:border-white/20 border border-white/[0.06] rounded-2xl p-4 text-left flex flex-col gap-2 transition-colors group"
            >
              <div
                className="size-8 rounded-lg flex items-center justify-center"
                style={{ background: `${color}18` }}
              >
                <Icon size={15} style={{ color }} />
              </div>
              <div>
                <p className="text-white text-sm font-medium">{label}</p>
                <p className="text-neutral-500 text-xs mt-0.5">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};

const CoverageBar = ({
  label, value, total, color,
}: { label: string; value: number; total: number; color: string }) => {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-neutral-500 mb-1.5">
        <span>{label}</span>
        <span>{value}/{total} ({pct}%)</span>
      </div>
      <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
};