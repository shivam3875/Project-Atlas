import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Lock, Unlock, Shield, Box, Zap,
  AlertCircle, ChevronDown, ChevronRight,
} from "lucide-react";
import { getApiExplorer, getDocContent } from "../services/api";
import { LoadingSkeleton } from "../components/shared/LoadingSkeleton";
import type { ApiDoc } from "../types";

const METHOD_COLOR: Record<string, string> = {
  GET: "#a6e3a1", POST: "#89b4fa", PUT: "#f9e2af",
  DELETE: "#f38ba8", PATCH: "#fab387",
};

const METHOD_BG: Record<string, string> = {
  GET: "#a6e3a114", POST: "#89b4fa14", PUT: "#f9e2af14",
  DELETE: "#f38ba814", PATCH: "#fab38714",
};

interface RouteDoc {
  purpose?: string;
  authenticationRequired?: boolean;
  authenticationNotes?: string;
  validationNotes?: string;
  commonErrors?: string[];
  businessRules?: string[];
  method?: string;
  path?: string;
  controller?: string | null;
  handlerName?: string;
  middleware?: string[];
  requestType?: string;
  responseType?: string;
  featureId?: string;
}

export const ApiExplorerPage = () => {
  const { id } = useParams();
  const [routes, setRoutes] = useState<ApiDoc[]>([]);
  const [grouped, setGrouped] = useState<Record<string, ApiDoc[]>>({});
  const [selected, setSelected] = useState<ApiDoc | null>(null);
  const [routeDoc, setRouteDoc] = useState<RouteDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [docLoading, setDocLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!id) return;
    getApiExplorer(id)
      .then((d) => {
        const arr: ApiDoc[] = Array.isArray(d) ? d : (d as any)?.routes ?? [];
        setRoutes(arr);
        setGrouped(groupByPrefix(arr));
        if (arr.length) selectRoute(arr[0]);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const selectRoute = async (route: ApiDoc) => {
    setSelected(route);
    setRouteDoc(null);
    if (!id) return;
    setDocLoading(true);
    try {
      const doc = await getDocContent(id, route.routeId, "api");
      setRouteDoc(doc);
    } catch {
      // doc not generated — show mechanical fields only
      setRouteDoc(null);
    } finally {
      setDocLoading(false);
    }
  };

  const filteredRoutes = routes.filter(
    (r) =>
      r.path.toLowerCase().includes(filter.toLowerCase()) ||
      r.method.toLowerCase().includes(filter.toLowerCase())
  );

  const filteredGrouped = groupByPrefix(filteredRoutes);

  if (loading) return <div className="p-8"><LoadingSkeleton rows={5} /></div>;

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: Route list ── */}
      <div className="w-64 border-r border-white/[0.06] flex flex-col flex-shrink-0">
        {/* Filter */}
        <div className="p-3 border-b border-white/[0.06] flex-shrink-0">
          <input
            placeholder="Filter routes..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full bg-neutral-900 border border-white/[0.06] rounded-xl text-white text-[13px] px-3 py-2 outline-none placeholder:text-neutral-700"
          />
        </div>

        {/* Route groups */}
        <div className="flex-1 overflow-auto p-2">
          {Object.entries(filteredGrouped).map(([prefix, prefixRoutes]) => (
            <div key={prefix} className="mb-1">
              {/* Group header */}
              <button
                onClick={() =>
                  setCollapsed((prev) => {
                    const next = new Set(prev);
                    next.has(prefix) ? next.delete(prefix) : next.add(prefix);
                    return next;
                  })
                }
                className="flex items-center gap-2 w-full px-2 py-1.5 text-neutral-500 hover:text-neutral-300 text-[11px] font-medium uppercase tracking-wider transition-colors"
              >
                {collapsed.has(prefix)
                  ? <ChevronRight size={11} />
                  : <ChevronDown size={11} />
                }
                {prefix}
                <span className="ml-auto text-[10px] text-neutral-700">
                  {prefixRoutes.length}
                </span>
              </button>

              {/* Routes in group */}
              {!collapsed.has(prefix) &&
                prefixRoutes.map((r) => {
                  const active = selected?.routeId === r.routeId;
                  return (
                    <button
                      key={r.routeId}
                      onClick={() => selectRoute(r)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left transition-colors"
                      style={{
                        background: active
                          ? "rgba(139,92,246,0.12)"
                          : "transparent",
                      }}
                    >
                      <span
                        className="text-[10px] font-bold w-11 flex-shrink-0"
                        style={{ color: METHOD_COLOR[r.method] ?? "#cdd6f4" }}
                      >
                        {r.method}
                      </span>
                      <span
                        className="text-[13px] truncate"
                        style={{ color: active ? "#e2e8f0" : "#6c7086" }}
                      >
                        {r.path}
                      </span>
                    </button>
                  );
                })}
            </div>
          ))}

          {filteredRoutes.length === 0 && (
            <p className="text-neutral-600 text-xs px-3 py-2">No routes found.</p>
          )}
        </div>
      </div>

      {/* ── Main: Route detail ── */}
      <div className="flex-1 overflow-auto p-8 flex flex-col gap-6 min-w-0">
        {!selected ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            Select a route
          </div>
        ) : (
          <>
            {/* Route header */}
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <div
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold"
                  style={{
                    color: METHOD_COLOR[selected.method] ?? "#cdd6f4",
                    borderColor: `${METHOD_COLOR[selected.method] ?? "#6c7086"}33`,
                    background: METHOD_BG[selected.method] ?? "#1e1e2e",
                  }}
                >
                  {selected.method}
                </div>
                <span className="text-white text-xl font-mono">{selected.path}</span>
                {(routeDoc?.authenticationRequired ?? false) ? (
                  <div className="flex items-center gap-1.5 text-yellow-400 text-xs border border-yellow-400/20 bg-yellow-400/10 px-2.5 py-1 rounded-full">
                    <Lock size={11} /> Auth required
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-neutral-500 text-xs border border-white/[0.06] px-2.5 py-1 rounded-full">
                    <Unlock size={11} /> Public
                  </div>
                )}
              </div>

              {/* Purpose */}
              {routeDoc?.purpose && (
                <p className="text-neutral-400 text-sm mt-3 leading-6 max-w-2xl">
                  {routeDoc.purpose}
                </p>
              )}
              {!routeDoc && !docLoading && (
                <p className="text-neutral-600 text-sm mt-3">
                  AI documentation not generated yet.
                </p>
              )}
            </div>

            {docLoading && <LoadingSkeleton rows={4} />}

            {!docLoading && (
              <div className="grid grid-cols-2 gap-6">
                {/* Left column */}
                <div className="flex flex-col gap-5">

                  {/* Authentication */}
                  <RouteSection title="Authentication" icon={<Lock size={13} className="text-yellow-400" />}>
                    <p className="text-neutral-300 text-sm leading-6">
                      {routeDoc?.authenticationNotes ?? (
                        (routeDoc?.authenticationRequired ?? false)
                          ? "Authentication required."
                          : "No authentication required."
                      )}
                    </p>
                  </RouteSection>

                  {/* Validation */}
                  <RouteSection title="Validation">
                    <p className="text-neutral-300 text-sm leading-6">
                      {routeDoc?.validationNotes ?? "No validation info available."}
                    </p>
                  </RouteSection>

                  {/* Request */}
                  <RouteSection title="Request">
                    <code className="text-neutral-300 text-xs bg-neutral-950 px-3 py-2 rounded-lg block">
                      {/* {selected.requestType || "—"} */}
                      req
                    </code>
                  </RouteSection>

                  {/* Response */}
                  <RouteSection title="Response">
                    <code className="text-neutral-300 text-xs bg-neutral-950 px-3 py-2 rounded-lg block">
                      {/* {selected.responseType || "—"} */}
                      res
                    </code>
                  </RouteSection>

                </div>

                {/* Right column */}
                <div className="flex flex-col gap-5">

                  {/* Business Rules */}
                  {routeDoc?.businessRules && routeDoc.businessRules.length > 0 && (
                    <RouteSection title="Business Rules" icon={<Zap size={13} className="text-green-400" />}>
                      <ul className="flex flex-col gap-2">
                        {routeDoc.businessRules.map((rule, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                            <ChevronRight size={13} className="text-green-400 mt-0.5 flex-shrink-0" />
                            {rule}
                          </li>
                        ))}
                      </ul>
                    </RouteSection>
                  )}

                  {/* Common Errors */}
                  {routeDoc?.commonErrors && routeDoc.commonErrors.length > 0 && (
                    <RouteSection title="Common Errors" icon={<AlertCircle size={13} className="text-red-400" />}>
                      <ul className="flex flex-col gap-2">
                        {routeDoc.commonErrors.map((err, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                            <span className="text-red-400 flex-shrink-0 mt-0.5">·</span>
                            {err}
                          </li>
                        ))}
                      </ul>
                    </RouteSection>
                  )}

                  {/* Controller + Middleware */}
                  <RouteSection title="Handler" icon={<Box size={13} className="text-blue-400" />}>
                    <div className="flex flex-col gap-2">
                      {selected.controller && (
                        <div className="flex items-center gap-2">
                          <span className="text-neutral-600 text-xs w-20">Controller</span>
                          <span className="text-neutral-200 text-sm">{selected.controller}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-neutral-600 text-xs w-20">Handler</span>
                        <span className="text-neutral-200 text-sm font-mono">
                          {selected.handlerName}
                        </span>
                      </div>
                    </div>
                  </RouteSection>

                  {/* Middleware */}
                  {selected.middleware && selected.middleware.length > 0 && (
                    <RouteSection title="Middleware" icon={<Shield size={13} className="text-indigo-400" />}>
                      <div className="flex flex-wrap gap-2">
                        {selected.middleware.map((mw) => (
                          <span
                            key={mw}
                            className="text-[12px] px-2.5 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                          >
                            {mw}
                          </span>
                        ))}
                      </div>
                    </RouteSection>
                  )}

                  {/* Feature */}
                  {(routeDoc?.featureId ?? selected.featureId) && (
                    <RouteSection title="Feature" icon={<Zap size={13} className="text-purple-400" />}>
                      <span className="text-purple-300 text-sm capitalize">
                        {routeDoc?.featureId ?? selected.featureId}
                      </span>
                    </RouteSection>
                  )}

                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

/* ── Helpers ── */

const RouteSection = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div>
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-neutral-500 text-xs font-medium uppercase tracking-widest">
        {title}
      </span>
    </div>
    <div className="bg-neutral-900 border border-white/[0.06] rounded-xl p-4">
      {children}
    </div>
  </div>
);

const groupByPrefix = (routes: ApiDoc[]): Record<string, ApiDoc[]> => {
  const groups: Record<string, ApiDoc[]> = {};
  for (const route of routes) {
    // Take first non-empty segment as the group key, e.g. "/api/users/..." → "users"
    const segments = route.path.split("/").filter(Boolean);
    const key = segments.find((s) => s !== "api" && s !== "v1" && s !== "v2") ?? "root";
    if (!groups[key]) groups[key] = [];
    groups[key].push(route);
  }
  return groups;
};