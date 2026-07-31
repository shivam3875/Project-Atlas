import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GitBranch, ArrowRight, Plus, Loader2 } from "lucide-react";
import { getAllProjects, createProject, analyzeProject } from "../services/api";
import type { Project } from "../types";

const STATUS_COLOR: Record<string, string> = {
  completed: "#a6e3a1", analyzing: "#89b4fa",
  cloning: "#fab387", scanning: "#fab387",
  ready: "#89dceb", failed: "#f38ba8", pending: "#6c7086",
};

export const ProjectsPage = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [url, setUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAllProjects().then(setProjects).finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!url.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const { project } = await createProject(url.trim());
      navigate(`/project/${project._id}`);
      await analyzeProject(project._id);
    } catch (err) {
      setError((err as Error).message);
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-start pt-20 px-4">
      {/* Header */}
      <div className="flex flex-col items-center gap-4 mb-12">
        <div className="size-12 bg-neutral-900 border border-white/10 rounded-2xl flex items-center justify-center">
          <GitBranch className="size-6 text-purple-400" />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight">Project Atlas</h1>
        <p className="text-neutral-400 text-sm text-center max-w-lg">
          AI-powered code intelligence. Analyze any repository and explore its architecture, features, APIs, and documentation.
        </p>
      </div>

      {/* Input */}
      <div className="w-full max-w-2xl">
        <div className="bg-neutral-900 border border-white/10 rounded-2xl p-2 flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            placeholder="https://github.com/username/repository"
            className="flex-1 bg-neutral-950 text-white text-sm rounded-xl px-4 py-3 outline-none placeholder:text-neutral-600 border border-white/5"
          />
          <button
            onClick={handleCreate}
            disabled={creating || !url.trim()}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl px-5 py-3 transition-colors"
          >
            {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            {creating ? "Cloning..." : "Analyze"}
          </button>
        </div>
        {error && (
          <p className="text-red-400 text-xs mt-2 px-1">{error}</p>
        )}
      </div>

      {/* Projects list */}
      <div className="w-full max-w-2xl mt-12">
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-neutral-900 border border-white/10 rounded-2xl h-16 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-neutral-900 border border-white/10 rounded-2xl p-10 text-center">
            <GitBranch className="size-8 text-neutral-600 mx-auto mb-3" />
            <p className="text-neutral-400 text-sm">No projects yet. Paste a GitHub URL above to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-white font-medium">Recent Projects</h2>
              <span className="text-neutral-500 text-xs">{projects.length} repositories</span>
            </div>
            {projects.map((p) => (
              <div
                key={p._id}
                onClick={() => navigate(`/project/${p._id}`)}
                className="bg-neutral-900 border border-white/10 hover:border-white/30 rounded-2xl p-4 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="size-10 bg-neutral-800 rounded-xl flex items-center justify-center">
                    <GitBranch size={16} className="text-neutral-300" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{p.name}</p>
                    <p className="text-neutral-500 text-xs">{p.repoUrl}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className="text-[11px] font-medium px-2.5 py-1 rounded-full text-neutral-900"
                    style={{ background: STATUS_COLOR[p.status] ?? "#6c7086" }}
                  >
                    {p.status}
                  </span>
                  <ArrowRight size={15} className="text-neutral-500" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};