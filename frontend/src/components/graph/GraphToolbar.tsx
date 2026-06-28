
import { useState } from "react";
import type { NodeTypeFilter } from "../../hooks/useGraphFilters";
import { 
  ArrowDownIcon, 
  ArrowUpIcon, 
  Search, 
  X,
  Hexagon,
  Gamepad2,
  Settings,
  Database,
  Waypoints,
  Box,
  FileText,
  Settings2
} from "lucide-react";

interface FilterOption {
  type: NodeTypeFilter;
  label: string;
  icon: React.ElementType;
}

const FILTER_OPTIONS: FilterOption[] = [
  { type: "all", label: "All", icon: Hexagon },
  { type: "controller", label: "Controllers", icon: Gamepad2 },
  { type: "service", label: "Services", icon: Settings },
  { type: "repository", label: "Repositories", icon: Database },
  { type: "route", label: "Routes", icon: Waypoints },
  { type: "component", label: "Components", icon: Box },
  { type: "page", label: "Pages", icon: FileText },
  { type: "hook", label: "Hooks", icon: Settings2 },
];

interface GraphToolbarProps {
  activeFilter: NodeTypeFilter;
  onFilterChange: (filter: NodeTypeFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  typeCounts: Record<string, number>;
  totalNodes: number;
  visibleNodes: number;
}

const GraphToolbar = ({
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  typeCounts,
  totalNodes,
  visibleNodes,
}: GraphToolbarProps) => {
  const [stack, setStack] = useState(false);

  return (
    <div
      className={`absolute left-0 top-0 z-10 flex w-[280px] flex-col gap-3 rounded-br-xl border-b border-r border-zinc-200 bg-white/95 p-4 pb-0 backdrop-blur transition-transform duration-300 ease-in-out shadow-sm ${
        stack ? "translate-y-0" : "-translate-y-[calc(100%-2.5rem)]"
      }`}
    >
      {/* Search */}
      <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 transition-colors focus-within:border-zinc-400 focus-within:bg-white focus-within:ring-1 focus-within:ring-zinc-400">
        <Search className="h-4 w-4 shrink-0 text-zinc-500" />
        <input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search nodes..."
          className="w-full bg-transparent text-sm font-medium text-zinc-900 outline-none placeholder:font-normal placeholder:text-zinc-400"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="rounded-sm text-zinc-400 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter buttons */}
      <div className="flex flex-col gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-2.5">
        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1">
          FILTER BY TYPE
        </div>

        {FILTER_OPTIONS.map((opt) => {
          const count = opt.type === "all" ? totalNodes : typeCounts[opt.type] ?? 0;
          if (opt.type !== "all" && count === 0) return null;

          const isActive = activeFilter === opt.type;
          const Icon = opt.icon;

          return (
            <button
              key={opt.type}
              onClick={() => onFilterChange(opt.type)}
              className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2 transition-all ${
                isActive
                  ? "bg-zinc-950 text-white shadow-sm"
                  : "bg-transparent text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span className="flex-1 text-left text-xs font-semibold">
                {opt.label}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-zinc-800 text-zinc-300"
                    : "bg-zinc-200 text-zinc-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Visible node count */}
      <div className="rounded-md border border-zinc-200 bg-zinc-50 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        Showing {visibleNodes} of {totalNodes} nodes
      </div>

      {/* Drawer Toggle */}
      <button 
        onClick={() => setStack(!stack)}
        className="flex h-10 w-full items-center justify-center text-zinc-400 hover:text-zinc-900 transition-colors"
      >
        {stack ? (
          <ArrowUpIcon className="h-5 w-5" />
        ) : (
          <ArrowDownIcon className="h-5 w-5" />
        )}
      </button>
    </div>
  );
};

export default GraphToolbar;