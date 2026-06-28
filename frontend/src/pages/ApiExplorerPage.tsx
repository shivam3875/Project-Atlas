import { useState } from "react";
import { useApiExplorer } from "../hooks/useApiExplorer";
import MethodBadge from "../components/api/MethodBadge";
import RouteDetailPanel from "../components/api/RouteDetailPanel";
import type { ApiRoute } from "../types/api";
import { useProjectId } from "../hooks/useProjectId";
import { Search, Loader2, AlertCircle, FileSearch } from "lucide-react";

const ApiExplorerPage = () => {
  const projectId = useProjectId();
  const { data, loading, error, selectedRoute, setSelectedRoute } =
    useApiExplorer(projectId);
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState<string>("ALL");

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-zinc-50">
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Loading API Explorer...</span>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex h-screen items-center justify-center bg-zinc-50">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="h-10 w-10 text-zinc-900" />
        <div>
          <h3 className="mb-1 text-lg font-semibold text-zinc-950">Something went wrong</h3>
          <p className="text-sm text-zinc-500">{error}</p>
        </div>
      </div>
    </div>
  );

  if (!data || data.total === 0) return (
    <div className="flex h-screen flex-col items-center justify-center bg-zinc-50 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white border border-zinc-200 shadow-sm">
        <FileSearch className="h-8 w-8 text-zinc-400" />
      </div>
      <h3 className="mb-1 text-lg font-semibold text-zinc-950">No API routes detected</h3>
      <p className="text-sm text-zinc-500 max-w-sm">Make sure the project has been analyzed and contains detectable endpoints.</p>
    </div>
  );

  // Filter routes (Logic unchanged)
  const filteredGroups: Record<string, ApiRoute[]> = {};
  for (const [resource, routes] of Object.entries(data.groups)) {
    const filtered = routes.filter((r) => {
      const matchesMethod =
        methodFilter === "ALL" || r.method === methodFilter;
      const matchesSearch =
        !searchQuery ||
        r.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.handlerName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesMethod && matchesSearch;
    });
    if (filtered.length > 0) filteredGroups[resource] = filtered;
  }

  const METHODS = ["ALL", "GET", "POST", "PUT", "PATCH", "DELETE"];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-zinc-50 text-zinc-950">
      
      {/* Left panel — route list */}
      <div 
        className={`flex flex-col border-r border-zinc-200 bg-white shadow-sm transition-all duration-300 ease-in-out ${
          selectedRoute ? "w-[360px] min-w-[360px]" : "w-full"
        }`}
      >
        {/* Header */}
        <div className="flex flex-col gap-1 border-b border-zinc-200 p-5 pb-4">
          <div className="text-lg font-bold tracking-tight text-zinc-950">
            API Explorer
          </div>
          <div className="text-xs font-medium text-zinc-500">
            {data.total} endpoints detected
          </div>

          {/* Search */}
          <div className="mt-4 flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 transition-colors focus-within:border-zinc-400 focus-within:bg-white focus-within:ring-1 focus-within:ring-zinc-400">
            <Search className="h-4 w-4 text-zinc-500 shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search routes..."
              className="flex-1 bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
            />
          </div>

          {/* Method filter */}
          <div className="mt-4 flex flex-wrap gap-2">
            {METHODS.map((m) => (
              <button
                key={m}
                onClick={() => setMethodFilter(m)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  methodFilter === m
                    ? "border-zinc-950 bg-zinc-950 text-white shadow-sm"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Route groups */}
        <div className="flex-1 overflow-y-auto">
          {Object.entries(filteredGroups).map(([resource, routes]) => (
            <div key={resource}>
              
              <div className="sticky top-0 z-10 border-b border-zinc-100 bg-zinc-50/95 px-5 py-2.5 backdrop-blur">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  /{resource}
                </span>
              </div>

              {routes.map((route, i) => {
                const isSelected = selectedRoute?.path === route.path && selectedRoute?.method === route.method;
                
                return (
                  <div
                    key={`${route.method}-${route.path}-${i}`}
                    onClick={() => setSelectedRoute(route)}
                    className={`flex cursor-pointer items-center gap-3 border-b border-zinc-100 px-5 py-3 transition-colors ${
                      isSelected 
                        ? "bg-zinc-950" 
                        : "bg-white hover:bg-zinc-50"
                    }`}
                  >
                    <div className="shrink-0">
                      <MethodBadge method={route.method} />
                    </div>
                    
                    <div className="flex flex-1 flex-col overflow-hidden">
                      <div 
                        className={`truncate text-[13px] font-medium ${
                          isSelected ? "text-white" : "text-zinc-900"
                        }`}
                      >
                        {route.path}
                      </div>
                      <div 
                        className={`mt-0.5 truncate text-[11px] ${
                          isSelected ? "text-zinc-400" : "text-zinc-500"
                        }`}
                      >
                        {route.controller.name} → {route.handlerName}
                      </div>
                    </div>

                    {route.hasDoc && (
                      <div 
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          isSelected ? "bg-white" : "bg-zinc-900"
                        }`} 
                        aria-label="Has documentation"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — route detail */}
      {selectedRoute && (
        <div className="flex-1 overflow-hidden bg-white">
          <RouteDetailPanel
            route={selectedRoute}
            projectId={projectId}
            onClose={() => setSelectedRoute(null)}
          />
        </div>
      )}
    </div>
  );
};

export default ApiExplorerPage;