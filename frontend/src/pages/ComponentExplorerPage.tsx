
import { useComponentExplorer } from "../hooks/useComponentExplorer";
import ComponentDetailPanel from "../components/components/ComponentDetailPanel";
import type { ReactComponent } from "../types/component";
import { useProjectId } from "../hooks/useProjectId";
import { Search, Box, Loader2, AlertCircle, LayoutTemplate } from "lucide-react";

const ComponentExplorerPage = () => {
  const projectId = useProjectId();
  const {
    data,
    loading,
    error,
    selectedComponent,
    setSelectedComponent,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    filteredGroups,
    availableTypes,
  } = useComponentExplorer(projectId);

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-zinc-50">
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Loading Component Explorer...</span>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex h-screen items-center justify-center bg-zinc-50">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="h-10 w-10 text-zinc-900" />
        <div>
          <h3 className="mb-1 text-lg font-semibold text-zinc-950">Something went wrong</h3>
          <p className="text-sm text-zinc-500 font-mono">{error}</p>
        </div>
      </div>
    </div>
  );

  if (!data || data.total === 0) return (
    <div className="flex h-screen flex-col items-center justify-center bg-zinc-50 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white border border-zinc-200 shadow-sm">
        <LayoutTemplate className="h-8 w-8 text-zinc-400" />
      </div>
      <h3 className="mb-1 text-lg font-semibold text-zinc-950">No components detected</h3>
      <p className="text-sm text-zinc-500 max-w-sm">Make sure the project has been analyzed and contains detectable React components.</p>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-zinc-50 text-zinc-950">
      
      {/* Left panel */}
      <div 
        className={`flex flex-col border-r border-zinc-200 bg-white shadow-sm transition-all duration-300 ease-in-out ${
          selectedComponent ? "w-[320px] min-w-[320px]" : "w-full"
        }`}
      >
        {/* Header */}
        <div className="flex flex-col gap-1 border-b border-zinc-200 p-5 pb-4">
          <div className="text-lg font-bold tracking-tight text-zinc-950">
            Component Explorer
          </div>
          <div className="text-xs font-medium text-zinc-500">
            {data.total} components detected
          </div>

          {/* Search */}
          <div className="mt-4 flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 transition-colors focus-within:border-zinc-400 focus-within:bg-white focus-within:ring-1 focus-within:ring-zinc-400">
            <Search className="h-4 w-4 text-zinc-500 shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search components..."
              className="flex-1 bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
            />
          </div>

          {/* Type filter */}
          <div className="mt-4 flex flex-wrap gap-2">
            {availableTypes.map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  typeFilter === type
                    ? "border-zinc-950 bg-zinc-950 text-white shadow-sm"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Component groups */}
        <div className="flex-1 overflow-y-auto p-2">
          {Object.entries(filteredGroups).map(([group, components]) => (
            <div key={group} className="mb-4 last:mb-0">
              <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {group} ({components.length})
              </div>

              <div className="flex flex-col gap-1">
                {components.map((component) => (
                  <ComponentRow
                    key={`${component.name}-${component.filePath}`}
                    component={component}
                    isSelected={selectedComponent?.name === component.name}
                    onClick={() => setSelectedComponent(component)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      {selectedComponent && (
        <div className="flex-1 overflow-hidden bg-white">
          <ComponentDetailPanel
            component={selectedComponent}
            projectId={projectId}
            onClose={() => setSelectedComponent(null)}
          />
        </div>
      )}
    </div>
  );
};

const ComponentRow = ({
  component,
  isSelected,
  onClick,
}: {
  component: ReactComponent;
  isSelected: boolean;
  onClick: () => void;
}) => (
  <div
    onClick={onClick}
    className={`group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
      isSelected 
        ? "bg-zinc-950 text-white" 
        : "text-zinc-900 hover:bg-zinc-100"
    }`}
  >
    <Box className={`h-4 w-4 shrink-0 ${isSelected ? "text-white" : "text-zinc-500 group-hover:text-zinc-900"}`} strokeWidth={2} />

    <div className="flex-1 overflow-hidden">
      <div className="truncate text-[13px] font-semibold tracking-tight">
        {component.name}
      </div>
    </div>

    {/* Indicators */}
    <div className="flex items-center gap-2.5 shrink-0">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
        {component.props.length > 0 && (
          <span className={isSelected ? "text-zinc-400" : "text-zinc-500"}>
            {component.props.length}p
          </span>
        )}
        {component.hooksUsed.length > 0 && (
          <span className={isSelected ? "text-zinc-400" : "text-zinc-500"}>
            {component.hooksUsed.length}h
          </span>
        )}
      </div>
      
      {component.hasDoc && (
        <div 
          className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-zinc-900"}`} 
          aria-label="Has documentation"
        />
      )}
    </div>
  </div>
);

export default ComponentExplorerPage;