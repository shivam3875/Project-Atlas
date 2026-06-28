
import { useState } from "react";
import { useGenerationProgress } from "../hooks/useGenerationProgress";
import { triggerDocGeneration } from "../services/projectApi";
import ProgressBar from "../components/progress/ProgressBar";
import { useProjectId } from "../hooks/useProjectId";
import {
  Clock,
  Zap,
  CheckCircle2,
  XCircle,
  FileText,
  Package,
  FolderTree,
  ClipboardList,
  Loader2,
  Play,
  RefreshCw,
  Server,
  Activity
} from "lucide-react";

// Shifted to Lucide icons and Tailwind zinc classes for strict B&W aesthetic
const STATUS_CONFIG = {
  PENDING: { colorClass: "text-zinc-500", label: "Pending", icon: Clock },
  RUNNING: { colorClass: "text-zinc-950", label: "Running", icon: Activity },
  COMPLETED: { colorClass: "text-zinc-950", label: "Completed", icon: CheckCircle2 },
  FAILED: { colorClass: "text-zinc-950", label: "Failed", icon: XCircle },
};

// Replaced emojis with icons and assigned grayscale hex colors 
// assuming the external ProgressBar component still requires hex props.
const PHASES = [
  { key: "functions" as const, label: "Functions", color: "#18181b", icon: Zap }, // zinc-900
  { key: "files" as const, label: "Files", color: "#27272a", icon: FileText }, // zinc-800
  { key: "subsystems" as const, label: "Subsystems", color: "#3f3f46", icon: Package }, // zinc-700
  { key: "modules" as const, label: "Modules", color: "#52525b", icon: FolderTree }, // zinc-600
  { key: "repository" as const, label: "Repository Docs", color: "#71717a", icon: ClipboardList }, // zinc-500
];

const GenerationProgressPage = () => {
  const projectId = useProjectId();
  const { data, loading, refetch } = useGenerationProgress(projectId);
  const [triggering, setTriggering] = useState(false);
  const [triggerError, setTriggerError] = useState<string | null>(null);

  const handleTrigger = async () => {
    setTriggering(true);
    setTriggerError(null);
    try {
      await triggerDocGeneration(projectId);
      setTimeout(refetch, 1000);
    } catch (err) {
      setTriggerError((err as Error).message);
    } finally {
      setTriggering(false);
    }
  };

  const formatDuration = (start: string, end: string | null): string => {
    const startMs = new Date(start).getTime();
    const endMs = end ? new Date(end).getTime() : Date.now();
    const seconds = Math.round((endMs - startMs) / 1000);
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-10">
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Loading pipeline...</span>
      </div>
    </div>
  );

  const status = data?.status ?? "PENDING";
  const statusConfig = STATUS_CONFIG[status];
  const StatusIcon = statusConfig.icon;
  const totalCoverage = data && data.totalItems > 0
    ? Math.round((data.processedItems / data.totalItems) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-zinc-50 p-6 md:p-10 lg:p-12">
      <div className="mx-auto max-w-6xl">
        
        {/* Header */}
        <div className="mb-10 border-b border-zinc-200 pb-8">
          <div className="text-xs font-bold tracking-wider text-zinc-500 mb-2">
            GENERATION CENTER
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-zinc-950 md:text-4xl">
            Documentation Pipeline
          </div>
          <div className="text-sm text-zinc-500 mt-2 font-medium flex items-center gap-2">
            <Server className="w-4 h-4" />
            Powered by BullMQ · 5 Workers · Auto-retries
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Progress trackers */}
          <div className="lg:col-span-2 flex flex-col gap-6">

            {/* Status Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <StatusIcon className={`w-6 h-6 ${statusConfig.colorClass} ${status === 'RUNNING' ? 'animate-pulse' : ''}`} />
                  <span className="text-xl font-bold tracking-tight text-zinc-950">
                    {statusConfig.label}
                  </span>
                </div>

                {data?.startedAt && (
                  <div className="text-sm font-medium text-zinc-500 mt-1">
                    {status === "RUNNING"
                      ? `Running for ${formatDuration(data.startedAt, null)}`
                      : status === "COMPLETED"
                      ? `Completed in ${formatDuration(data.startedAt, data.completedAt)}`
                      : `Started ${new Date(data.startedAt).toLocaleTimeString()}`}
                  </div>
                )}

                {data?.error && (
                  <div className="text-sm font-medium text-zinc-950 mt-2 p-2 bg-zinc-100 rounded-md border border-zinc-200">
                    Error: {data.error}
                  </div>
                )}
              </div>

              {/* Overall % */}
              <div className="sm:text-right">
                <div className="text-4xl font-extrabold tracking-tighter text-zinc-950 leading-none">
                  {totalCoverage}%
                </div>
                <div className="text-sm font-medium text-zinc-500 mt-2">
                  {data?.processedItems ?? 0} / {data?.totalItems ?? 0} items
                </div>
              </div>
            </div>

            {/* Phase progress bars */}
            <div className="bg-white border border-zinc-200 rounded-xl p-8 shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-6">
                PIPELINE PHASES
              </div>

              <div className="flex flex-col gap-5">
                {PHASES.map((phase) => {
                  const phaseData = data?.progress?.[phase.key] ?? {
                    completed: 0,
                    total: 0,
                    failed: 0,
                  };

                  return (
                    <ProgressBar
                      key={phase.key}
                      label={phase.label}
                      completed={phaseData.completed}
                      total={phaseData.total}
                      failed={phaseData.failed}
                      color={phase.color}
                      emoji={phase.icon}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Controls + Stats */}
          <div className="flex flex-col gap-6">

            {/* Controls Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-4">
                CONTROLS
              </div>

              <button
                onClick={handleTrigger}
                disabled={triggering || status === "RUNNING"}
                className={`
                  w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-semibold transition-all
                  ${status === "RUNNING" 
                    ? "bg-zinc-100 text-zinc-400 cursor-not-allowed border border-zinc-200" 
                    : "bg-zinc-950 text-white hover:bg-zinc-800 shadow-sm"
                  }
                `}
              >
                {triggering ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
                ) : status === "RUNNING" ? (
                  <><Activity className="w-4 h-4 animate-pulse" /> Running...</>
                ) : status === "COMPLETED" ? (
                  <><RefreshCw className="w-4 h-4" /> Regenerate All</>
                ) : (
                  <><Play className="w-4 h-4" /> Generate Docs</>
                )}
              </button>

              {triggerError && (
                <div className="text-sm text-zinc-950 mt-3 font-medium bg-zinc-100 p-2 rounded-md">
                  {triggerError}
                </div>
              )}

              <div className="text-xs font-medium text-zinc-500 mt-4 text-center">
                {status === "RUNNING"
                  ? "Auto-polling every 3 seconds..."
                  : "Polling stops when complete."}
              </div>
            </div>

            {/* Stats Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-4">
                PIPELINE STATS
              </div>

              <div className="flex flex-col">
                {[
                  { label: "Total Items", value: data?.totalItems ?? 0 },
                  { label: "Processed", value: data?.processedItems ?? 0 },
                  { label: "Failed", value: data?.failedItems ?? 0 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="flex justify-between items-center py-3 border-b border-zinc-100 last:border-0"
                  >
                    <span className="text-sm font-medium text-zinc-600">
                      {stat.label}
                    </span>
                    <span className="text-sm font-bold text-zinc-950">
                      {stat.value}
                    </span>
                  </div>
                ))}

                {data?.startedAt && (
                  <div className="flex justify-between items-center py-3 border-t border-zinc-100 mt-1">
                    <span className="text-sm font-medium text-zinc-600">Duration</span>
                    <span className="text-sm font-bold text-zinc-950">
                      {formatDuration(data.startedAt, data.completedAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Workers Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-4">
                WORKERS
              </div>
              <div className="flex flex-col gap-1">
                {[
                  { name: "FunctionDoc", concurrency: 3 },
                  { name: "FileDoc", concurrency: 3 },
                  { name: "SubsystemDoc", concurrency: 2 },
                  { name: "ModuleDoc", concurrency: 2 },
                  { name: "RepositoryDoc", concurrency: 2 },
                ].map((worker) => (
                  <div
                    key={worker.name}
                    className="flex justify-between items-center py-2.5 border-b border-zinc-50 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${status === "RUNNING" ? 'bg-zinc-950 animate-pulse' : 'bg-zinc-200'}`} />
                      <span className="text-sm font-medium text-zinc-600">
                        {worker.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-zinc-400 bg-zinc-100 px-2 py-1 rounded-md">
                      ×{worker.concurrency}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default GenerationProgressPage;