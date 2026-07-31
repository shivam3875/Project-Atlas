import {
  LayoutDashboard, GitBranch, Zap, Route, Database,
  Network, Search, Bot, AlertTriangle, BookOpen,
  Clock, Settings, Box,
} from "lucide-react";
import { useNavigate, useLocation, useParams } from "react-router-dom";

const NAV = [
  { label: "Overview", icon: LayoutDashboard, path: "" },
  { label: "Architecture", icon: GitBranch, path: "/architecture" },
  { label: "Features", icon: Zap, path: "/features" },
  { label: "API Explorer", icon: Route, path: "/api" },
  { label: "Database", icon: Database, path: "/database" },
  { label: "Dependency Graph", icon: Network, path: "/graph" },
  { label: "AI Assistant", icon: Bot, path: "/ai" },
  { label: "Search", icon: Search, path: "/search" },
  { label: "Impact Analysis", icon: AlertTriangle, path: "/impact" },
  { label: "Documentation", icon: BookOpen, path: "/docs" },
  { label: "Versions", icon: Clock, path: "/versions" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export const Sidebar = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const base = `/project/${id}`;

  return (
    <aside className="w-52 bg-neutral-950 border-r border-white/[0.06] flex flex-col flex-shrink-0">
      {/* Logo */}
      <div
        className="h-14 flex items-center gap-2.5 px-4 border-b border-white/[0.06] cursor-pointer flex-shrink-0"
        onClick={() => navigate("/")}
      >
        <div className="size-7 bg-purple-600 rounded-lg flex items-center justify-center">
          <Box size={14} className="text-white" />
        </div>
        <span className="text-white text-sm font-semibold tracking-tight">
          Project Atlas
        </span>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-0.5 p-2 flex-1 overflow-y-auto">
        {NAV.map(({ label, icon: Icon, path }) => {
          const to = `${base}${path}`;
          // exact match for overview, startsWith for others
          const active =
            path === ""
              ? location.pathname === to
              : location.pathname.startsWith(to);

          return (
            <button
              key={label}
              onClick={() => navigate(to)}
              className="flex items-center gap-2.5 px-3 py-[7px] rounded-lg text-[13px] transition-colors w-full text-left"
              style={{
                background: active ? "rgba(139,92,246,0.12)" : "transparent",
                color: active ? "#c4b5fd" : "#6c7086",
              }}
            >
              <Icon size={14} />
              {label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};