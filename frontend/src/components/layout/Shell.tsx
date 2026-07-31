import { Outlet, useParams } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useState, useEffect } from "react";
import { getDashboard, generateDocs, getProgress } from "../../services/api";

export const Shell = () => {
  const { id } = useParams();
  const [projectName, setProjectName] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!id) return;
    getDashboard(id)
      .then((d) => {
        setProjectName(d.project.name);
        setStatus(d.project.status);
      })
      .catch(() => {});
  }, [id]);

  const handleGenerate = async () => {
    if (!id) return;
    setGenerating(true);
    try {
      await generateDocs(id);
      const poll = setInterval(async () => {
        try {
          const progress = await getProgress(id);
          if (progress.status === "COMPLETED" || progress.status === "FAILED") {
            clearInterval(poll);
            setGenerating(false);
            setStatus("completed");
          }
        } catch {
          clearInterval(poll);
          setGenerating(false);
        }
      }, 3000);
    } catch {
      setGenerating(false);
    }
  };

  return (
    <div className="flex h-screen bg-neutral-950 overflow-hidden text-white">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar
          projectName={projectName}
          status={status}
          onGenerate={handleGenerate}
          generating={generating}
        />
        {/* Main workspace */}
        <main className="flex-1 overflow-auto bg-neutral-950">
          <Outlet />
        </main>
        {/* Status bar */}
        <div className="h-7 border-t border-white/5 bg-neutral-950 flex items-center px-4 gap-4 flex-shrink-0">
          <span className="text-neutral-600 text-[11px]">Project Atlas</span>
          {status && (
            <span className="text-neutral-600 text-[11px] flex items-center gap-1">
              <span
                className="size-1.5 rounded-full inline-block"
                style={{
                  background:
                    status === "completed" ? "#a6e3a1"
                    : status === "failed" ? "#f38ba8"
                    : "#89b4fa",
                }}
              />
              {status}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};