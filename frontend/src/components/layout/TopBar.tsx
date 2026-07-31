import { Search, RefreshCw, GitBranch, GitCommit, Bell } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";

interface TopBarProps {
  projectName?: string;
  status?: string;
  onGenerate?: () => void;
  generating?: boolean;
}

export const TopBar = ({
  projectName,
  status,
  onGenerate,
  generating,
}: TopBarProps) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const handleSearch = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && q.trim()) {
      navigate(`/project/${id}/search?q=${encodeURIComponent(q.trim())}`);
      setQ("");
    }
  };

  return (
    <header className="h-14 border-b border-white/[0.06] bg-neutral-950 flex items-center px-5 gap-4 flex-shrink-0">
      {/* Project + branch + commit */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-white text-sm font-medium">{projectName ?? "—"}</span>
        <span className="text-neutral-700">·</span>
        <GitBranch size={12} className="text-neutral-500" />
        <span className="text-neutral-500 text-xs">main</span>
        <span className="text-neutral-700">·</span>
        <GitCommit size={12} className="text-neutral-500" />
        <span className="text-neutral-600 text-xs font-mono">f6d8129</span>
      </div>

      {/* Search — center */}
      <div className="flex-1 flex items-center bg-neutral-900 border border-white/[0.06] hover:border-white/[0.12] rounded-xl px-3 py-1.5 gap-2 transition-colors max-w-md mx-auto">
        <Search size={12} className="text-neutral-600 flex-shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={handleSearch}
          placeholder="Search the repository..."
          className="bg-transparent text-white text-[13px] outline-none flex-1 placeholder:text-neutral-700"
        />
        <kbd className="text-neutral-700 text-[10px] border border-neutral-800 rounded px-1">⏎</kbd>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-300 text-[13px] px-3 py-1.5 rounded-lg border border-white/[0.06] hover:border-white/[0.12] transition-colors">
          <GitBranch size={13} />
          Sync
        </button>
        <button
          onClick={onGenerate}
          disabled={generating}
          className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-[13px] font-medium rounded-lg px-4 py-1.5 transition-colors"
        >
          <RefreshCw size={13} className={generating ? "animate-spin" : ""} />
          {generating ? "Generating..." : "Generate"}
        </button>
        <button className="size-8 flex items-center justify-center text-neutral-500 hover:text-neutral-300 rounded-lg hover:bg-neutral-900 transition-colors">
          <Bell size={15} />
        </button>
        <div className="size-8 bg-purple-600 rounded-full flex items-center justify-center text-white text-[11px] font-bold">
          U
        </div>
      </div>
    </header>
  );
};