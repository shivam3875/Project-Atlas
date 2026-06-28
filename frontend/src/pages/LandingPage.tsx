import { ArrowRight, GitBranch } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createProject, getAllProjects, analyzeProject, generateDocs } from "../services/projectApi";
import type { ProjectListItem } from "../services/projectApi";
import {
  LayoutDashboard,
  FolderTree,
  Network,
  Route,
  Blocks,
  Workflow,
  BarChart3,
} from "lucide-react";

const features = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Doc Explorer", icon: FolderTree },
  { label: "Architecture Graph", icon: Network },
  { label: "API Explorer", icon: Route },
  { label: "Components", icon: Blocks },
  { label: "BullMQ Queue", icon: Workflow },
  { label: "Coverage", icon: BarChart3 },
];

const STATUS_COLOR: Record<string, string> = {
  completed: "#46ab31",
  analyzing: "#89b4fa",
  cloning: "#fab387",
  scanning: "#fab387",
  ready: "#89dceb",
  failed: "#f38ba8",
  pending: "#6c7086",
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const data = await getAllProjects();
      setProjects(data);
    } catch {
      // non-fatal
    } finally {
      setProjectsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!repoUrl.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const { project } = await createProject(repoUrl.trim());
      navigate(`/project/${project._id}`);
      await analyzeProject(project._id);
      await generateDocs(project._id); //<<<-----
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div>
      <div className="bg-neutral-950 text-neutral-50 w-full h-fit min-h-screen min-w-full max-w-full overflow-visible">
        <div className="min-h-[956px] bg-neutral-950 text-neutral-50 flex w-full">
          <main className="bg-neutral-950 flex px-12 py-10 justify-center items-start flex-1 overflow-hidden">
            <div className="max-w-[760px] flex flex-col items-center w-full">
              {/* Hero */}

              <div className="size-12 shadow-sm rounded-2xl bg-neutral-900 border-white/10 border border-solid flex justify-center items-center">
                <GitBranch className="size-6 text-neutral-200" />
              </div>
              <div className="text-center mt-6">
                <h1 className="font-semibold text-neutral-50 text-4xl leading-10 tracking-tight">
                  Project Atlas
                </h1>
                <p className="max-w-[620px] text-[#a1a1a1] text-sm leading-6 mx-auto mt-4">
                  Analyze repositories, map architecture, and generate
                  documentation coverage insights across your codebase with a
                  single workflow.
                </p>
              </div>

              {/* Input */}

              <div className="mt-10 w-full">
                <div
                  className="shadow-sm rounded-2xl bg-neutral-900 border-white/10 border border-solid flex p-2 items-center gap-3"
                  onFocusCapture={(e) =>
                    (e.currentTarget.style.borderColor = "#e5e5e5")
                  }
                  onBlurCapture={(e) =>
                    (e.currentTarget.style.borderColor = "#313244")
                  }
                >
                  <div className="rounded-xl bg-neutral-950 flex px-4 py-3 items-center flex-1 gap-3">
                    <span style={{ fontSize: 18, flexShrink: 0 }}>🔗</span>
                    <input
                      className="flex items-center flex-1 gap-3 outline-none focus:outline-none"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="https://github.com/username/repository"
                    />
                  </div>
                  <button
                    onClick={handleSubmit}
                    disabled={loading || !repoUrl.trim()}
                    style={{
                      background:
                        loading || !repoUrl.trim()
                          ? "#e5e5e5"
                          : "linear-gradient(135deg, #89b4fa, #cba6f7)",
                      color: loading || !repoUrl.trim() ? "#181825" : "#171717",
                      cursor:
                        loading || !repoUrl.trim() ? "not-allowed" : "pointer",
                    }}
                    className="font-medium rounded-xl bg-neutral-200 text-neutral-900 text-sm leading-5 px-5 py-3"
                  >
                    Analyze
                  </button>
                </div>

                {error && (
                  <div
                    style={{
                      color: "#f38ba8",
                      fontSize: 12,
                      marginTop: 8,
                      padding: "8px 12px",
                      background: "#3a1c1c",
                      border: "1px solid #f38ba8",
                      borderRadius: 6,
                    }}
                  >
                    {error}
                  </div>
                )}

                <p className="text-[#a1a1a1] text-xs leading-4 mt-3 px-1">
                  Supports GitHub, GitLab, Bitbucket, monorepos, TypeScript,
                  JavaScript, Python, and Go repositories.
                </p>
              </div>

              {/* Feature pills */}
              <div className="flex justify-center mt-8 flex-wrap gap-2 w-full">
                {features.map(({ label, icon: Icon }) => (
                  <span className="rounded-full bg-neutral-900 text-[#a1a1a1] gap-1 flex items-center text-xs leading-4 border-white/10 border border-solid px-3 py-1.5">
                    <Icon size={15} /> {label}
                  </span>
                ))}
              </div>

              {/* Recent projects */}
              <div className="mt-14 w-full">
                <div className="flex justify-between items-center">
                  <h2 className="font-semibold text-lg leading-7 tracking-tight">
                    {projects.length > 0 ? "Recent Projects" : ""}
                  </h2>
                  <span className="text-[#a1a1a1] text-xs leading-4">
                    {projects.length > 0 ? "Latest analyzed repositories" : ""}
                  </span>
                </div>

                {projectsLoading && (
                  <div style={{ color: "#e5e5e5", fontSize: 13 }}>
                    Loading projects...
                  </div>
                )}

                {!projectsLoading && projects.length === 0 && (
                  <div
                    style={{
                      background: "#171717",
                      border: "1px solid #313244",
                      borderRadius: 10,
                      padding: "24px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: 28, marginBottom: 8 }}>🚀</div>
                    <div style={{ color: "#e5e5e5", fontSize: 13 }}>
                      No projects yet. Paste a GitHub URL above to get started.
                    </div>
                  </div>
                )}

                <div className="flex mt-5 flex-col gap-3">
                  {projects.map((project) => (
                    <div
                      key={project._id}
                      className="shadow-sm rounded-2xl bg-neutral-900 border-white/10 border border-solid flex p-4 justify-between items-center"
                      onClick={() => navigate(`/project/${project._id}`)}
                      style={{
                        transition: "border-color 0.15s",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.borderColor = "#e5e5e5")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.borderColor = "#313244")
                      }
                    >
                      <div className="flex items-center gap-4">
                        {/* Icon */}
                        <div className="size-11 rounded-xl bg-neutral-800 text-neutral-50 flex justify-center items-center">
                          <GitBranch className="size-5" />
                        </div>
                        {/* Info */}
                        <div className="flex flex-col">
                          <span className="font-medium text-neutral-50 text-sm leading-5">
                            {project.name}
                          </span>
                          <span className="text-[#a1a1a1] text-xs leading-4">
                            {project.repoUrl}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className="font-medium rounded-full bg-[#6c7086] text-white text-[11px] px-2.5 py-1"
                            style={{
                              background: `${STATUS_COLOR[project.status] ?? "#6c7086"}`,
                            }}
                          >
                            {project.status}
                          </span>
                          <span className="text-[#a1a1a1] text-xs leading-4">
                            {new Date(project.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <ArrowRight className="size-4 text-[#a1a1a1]" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}



