import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import {
  Search, Zap, Route, Box, Database,
  Blocks, FileCode, Hash, Package, X,
} from "lucide-react";
import { searchProject } from "../services/api";
import type { SearchResult } from "../types";

const TYPE_META: Record<string, {
  label: string;
  icon: React.ElementType;
  color: string;
}> = {
  feature:     { label: "Feature",     icon: Zap,      color: "#cba6f7" },
  route:       { label: "Route",       icon: Route,    color: "#89dceb" },
  controller:  { label: "Controller",  icon: Box,      color: "#89b4fa" },
  service:     { label: "Service",     icon: Package,  color: "#a6e3a1" },
  repository:  { label: "Repository",  icon: Database, color: "#fab387" },
  collection:  { label: "Collection",  icon: Hash,     color: "#f38ba8" },
  component:   { label: "Component",   icon: Blocks,   color: "#f9e2af" },
  page:        { label: "Page",        icon: FileCode, color: "#cba6f7" },
  externalApi: { label: "External API",icon: Package,  color: "#eba0ac" },
  hook:        { label: "Hook",        icon: Zap,      color: "#b4befe" },
};

const ALL_TYPES = Object.keys(TYPE_META);

const SUGGESTED = [
  "authentication", "user", "payment", "JWT",
  "login", "order", "middleware", "stripe",
];

export const SearchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeType, setActiveType] = useState<string>("all");
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const initial = searchParams.get("q");
    if (initial && id) runSearch(initial);
  }, []);

  const runSearch = async (query: string) => {
    if (!id || !query.trim()) return;
    setLoading(true);
    setHasSearched(true);
    try {
      const data = await searchProject(id, query);
      setResults(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setSearchParams(q ? { q } : {});
    runSearch(q);
  };

  const filtered =
    activeType === "all"
      ? results
      : results.filter((r) => r.type === activeType);

  // Count per type
  const typeCounts = results.reduce<Record<string, number>>((acc, r) => {
    acc[r.type] = (acc[r.type] ?? 0) + 1;
    return acc;
  }, {});

  const activeTypes = ALL_TYPES.filter((t) => typeCounts[t]);

  return (
    <div className="flex flex-col h-full overflow-hidden p-8 gap-6">

      {/* ── Search bar ── */}
      <div>
        <h1 className="text-white text-2xl font-semibold mb-4">Search</h1>
        <div className="flex gap-3">
          <div className="flex-1 flex items-center bg-neutral-900 border border-white/[0.08] hover:border-white/[0.15] focus-within:border-purple-500/60 rounded-2xl px-4 py-3 gap-3 transition-colors">
            <Search size={16} className="text-neutral-500 flex-shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search features, routes, services, collections, components..."
              className="flex-1 bg-transparent text-white text-[15px] outline-none placeholder:text-neutral-700"
              autoFocus
            />
            {q && (
              <button
                onClick={() => { setQ(""); setResults([]); setHasSearched(false); }}
                className="text-neutral-600 hover:text-neutral-300 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={handleSearch}
            disabled={!q.trim() || loading}
            className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-medium rounded-2xl px-6 transition-colors"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        {/* Suggested tags */}
        {!hasSearched && (
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <span className="text-neutral-600 text-xs">Try:</span>
            {SUGGESTED.map((s) => (
              <button
                key={s}
                onClick={() => { setQ(s); runSearch(s); setSearchParams({ q: s }); }}
                className="text-xs px-3 py-1 rounded-full border border-white/[0.06] text-neutral-400 hover:text-white hover:border-white/20 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Results ── */}
      {hasSearched && (
        <div className="flex gap-6 flex-1 min-h-0 overflow-hidden">

          {/* Type filters — left sidebar */}
          {results.length > 0 && (
            <div className="w-44 flex-shrink-0 flex flex-col gap-1 pt-1">
              <button
                onClick={() => setActiveType("all")}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors w-full text-left"
                style={{
                  background: activeType === "all" ? "rgba(139,92,246,0.12)" : "transparent",
                  color: activeType === "all" ? "#c4b5fd" : "#6c7086",
                }}
              >
                <span>All results</span>
                <span className="text-[11px]">{results.length}</span>
              </button>
              {activeTypes.map((t) => {
                const meta = TYPE_META[t];
                if (!meta) return null;
                const Icon = meta.icon;
                const active = activeType === t;
                return (
                  <button
                    key={t}
                    onClick={() => setActiveType(t)}
                    className="flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors w-full text-left"
                    style={{
                      background: active ? `${meta.color}18` : "transparent",
                      color: active ? meta.color : "#6c7086",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={13} />
                      {meta.label}
                    </div>
                    <span className="text-[11px]">{typeCounts[t]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Result list */}
          <div className="flex-1 overflow-auto flex flex-col gap-2 min-w-0">
            {loading && (
              <div className="flex flex-col gap-2 animate-pulse">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-16 bg-neutral-900 rounded-2xl" />
                ))}
              </div>
            )}

            {!loading && filtered.length === 0 && hasSearched && (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Search size={32} className="text-neutral-700 mb-3" />
                <p className="text-neutral-400 text-sm">No results for "{q}"</p>
                <p className="text-neutral-600 text-xs mt-1">
                  Try a different keyword or check if docs have been generated
                </p>
              </div>
            )}

            {!loading && filtered.map((result) => {
              const meta = TYPE_META[result.type] ?? {
                label: result.type, icon: Package, color: "#6c7086",
              };
              const Icon = meta.icon;
              return (
                <div
                  key={result.id}
                  className="bg-neutral-900 hover:border-white/20 border border-white/[0.06] rounded-2xl p-4 flex items-start gap-4 cursor-pointer transition-colors group"
                  onClick={() => {
                    if (result.type === "feature" && result.featureId) {
                      navigate(`/project/${id}/features`);
                    } else if (result.type === "route") {
                      navigate(`/project/${id}/api`);
                    } else if (result.type === "collection") {
                      navigate(`/project/${id}/database`);
                    }
                  }}
                >
                  {/* Icon */}
                  <div
                    className="size-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${meta.color}18` }}
                  >
                    <Icon size={15} style={{ color: meta.color }} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-white text-sm font-medium truncate">
                        {result.title}
                      </span>
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style={{ background: `${meta.color}18`, color: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    {result.featureId && (
                      <p className="text-neutral-600 text-xs">
                        Feature: {result.featureId}
                      </p>
                    )}
                    {result.metadata?.methods && (
                      <p className="text-neutral-600 text-xs truncate">
                        Methods: {(result.metadata.methods as string[]).slice(0, 4).join(", ")}
                      </p>
                    )}
                    {result.metadata?.path && (
                      <p className="text-neutral-600 text-xs font-mono">
                        {result.metadata.method} {result.metadata.path}
                      </p>
                    )}
                  </div>

                  {/* Navigate hint */}
                  <span className="text-neutral-700 text-[11px] group-hover:text-neutral-400 transition-colors flex-shrink-0 self-center">
                    Open →
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Empty state (before search) ── */}
      {!hasSearched && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <div className="size-16 bg-neutral-900 rounded-2xl flex items-center justify-center">
            <Search size={24} className="text-neutral-600" />
          </div>
          <div>
            <p className="text-neutral-300 text-sm font-medium">Search the entire codebase</p>
            <p className="text-neutral-600 text-xs mt-1 max-w-sm">
              Find features, routes, services, repositories, collections, components and more
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            {ALL_TYPES.slice(0, 6).map((t) => {
              const meta = TYPE_META[t];
              const Icon = meta.icon;
              return (
                <div
                  key={t}
                  className="flex items-center gap-2 px-3 py-2 bg-neutral-900 border border-white/[0.06] rounded-xl"
                >
                  <Icon size={13} style={{ color: meta.color }} />
                  <span className="text-neutral-400 text-xs">{meta.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};