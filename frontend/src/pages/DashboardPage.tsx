
import { useEffect, useState } from "react";
import { 
  Loader2, 
  AlertCircle, 
  Link , 
  FileCode2, 
  Files, 
  Code2, 
  Braces, 
  Box, 
  Network,
  CheckCircle2,
  Clock,
  Activity,
  XCircle,
  Database
} from "lucide-react";
import { getProjectDashboard } from "../services/projectApi";
import type { ProjectDashboard } from "../services/projectApi";
import { useProjectId } from "../hooks/useProjectId";

// Mapped statuses to black/white/zinc Tailwind classes and Lucide icons
const statusConfig: Record<string, { bg: string; text: string; icon: React.ElementType }> = {
  completed: { bg: "bg-zinc-900", text: "text-white", icon: CheckCircle2 },
  COMPLETED: { bg: "bg-zinc-900", text: "text-white", icon: CheckCircle2 },
  analyzing: { bg: "bg-zinc-200", text: "text-zinc-900", icon: Activity },
  RUNNING: { bg: "bg-zinc-200", text: "text-zinc-900", icon: Activity },
  cloning: { bg: "bg-zinc-100", text: "text-zinc-600", icon: Database },
  failed: { bg: "bg-white border border-zinc-300", text: "text-zinc-950", icon: XCircle },
  FAILED: { bg: "bg-white border border-zinc-300", text: "text-zinc-950", icon: XCircle },
  pending: { bg: "bg-zinc-50 border border-zinc-200", text: "text-zinc-500", icon: Clock },
  NOT_STARTED: { bg: "bg-zinc-50 border border-zinc-200", text: "text-zinc-500", icon: Clock },
};

const StatCard = ({
  title,
  value,
  icon: Icon,
  sub,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  sub?: string;
}) => (
  <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
    <div className="flex items-center justify-between space-y-0 pb-2">
      <h3 className="text-sm font-medium tracking-tight text-zinc-500">{title}</h3>
      <Icon className="h-4 w-4 text-zinc-400" />
    </div>
    <div className="flex flex-col gap-1">
      <div className="text-3xl font-bold tracking-tight text-zinc-950">{value}</div>
      {sub && <p className="text-xs text-zinc-500">{sub}</p>}
    </div>
  </div>
);

const CoverageBar = ({
  label,
  value,
}: {
  label: string;
  value: number;
}) => (
  <div className="mb-5 last:mb-0">
    <div className="mb-2 flex items-center justify-between text-sm font-medium text-zinc-700">
      <span>{label}</span>
      <span className="text-zinc-950">{value}%</span>
    </div>
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
      <div 
        className="h-full bg-zinc-900 transition-all duration-700 ease-in-out"
        style={{ width: `${value}%` }} 
      />
    </div>
  </div>
);

const DashboardPage = () => {
  const projectId = useProjectId();
  const [dashboard, setDashboard] = useState<ProjectDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, [projectId]);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProjectDashboard(projectId);
      setDashboard(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-10">
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Loading dashboard...</span>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-10">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="h-10 w-10 text-zinc-900" />
        <div>
          <h3 className="mb-1 text-lg font-semibold text-zinc-950">Something went wrong</h3>
          <p className="text-sm text-zinc-500">{error}</p>
        </div>
      </div>
    </div>
  );

  if (!dashboard) return null;

  const { project, stats, documentation } = dashboard;
  const status = statusConfig[documentation.generationStatus] ?? statusConfig.pending;
  const StatusIcon = status.icon;

  return (
    <div className="min-h-screen bg-zinc-50 p-6 md:p-10 lg:p-12">
      <div className="mx-auto max-w-7xl">
        
        {/* Header Section */}
        <div className="mb-10 flex flex-col items-start gap-4 border-b border-zinc-200 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold tracking-wider text-zinc-500">PROJECT DASHBOARD</span>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 md:text-4xl">
              {project.name}
            </h1>
            <a 
              href={project.repoUrl} 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              <Link  className="h-4 w-4" />
              {project.repoUrl}
            </a>
          </div>
          
          <div className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold shadow-sm ${status.bg} ${status.text}`}>
            <StatusIcon className="h-4 w-4" />
            {documentation.generationStatus}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mb-10">
          <h2 className="mb-4 text-sm font-bold tracking-wider text-zinc-500">REPOSITORY STATS</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <StatCard icon={Files} title="Total Files" value={stats.totalFiles} />
            <StatCard icon={FileCode2} title="Analyzed Files" value={stats.analyzedFiles} />
            <StatCard icon={Braces} title="Functions" value={stats.totalFunctions} />
            <StatCard icon={Code2} title="Classes" value={stats.totalClasses} />
            <StatCard icon={Network} title="API Routes" value={stats.totalRoutes} />
            <StatCard icon={Box} title="Components" value={stats.totalComponents} />
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          
          {/* Documentation Coverage */}
          <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-sm font-bold tracking-wider text-zinc-500">DOCUMENTATION COVERAGE</h2>
            <div className="flex flex-1 flex-col justify-center gap-4">
              <CoverageBar
                label={`Functions (${documentation.functionDocs}/${stats.totalFunctions})`}
                value={documentation.functionCoverage}
              />
              <CoverageBar
                label={`Files (${documentation.fileDocs}/${stats.analyzedFiles})`}
                value={documentation.fileCoverage}
              />
            </div>
          </div>

          {/* Generation Info */}
          <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-sm font-bold tracking-wider text-zinc-500">GENERATION INFO</h2>
            <div className="flex flex-col gap-6">
              
              <div className="flex items-center gap-4 border-b border-zinc-100 pb-6 last:border-0 last:pb-0">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
                  <FileCode2 className="h-6 w-6 text-zinc-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-500">Total Docs Generated</p>
                  <p className="text-2xl font-bold tracking-tight text-zinc-950">{documentation.totalDocs}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 border-b border-zinc-100 pb-6 last:border-0 last:pb-0">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
                  <Clock className="h-6 w-6 text-zinc-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-500">Last Generated</p>
                  <p className="text-base font-semibold text-zinc-900">
                    {documentation.lastGeneratedAt
                      ? new Date(documentation.lastGeneratedAt).toLocaleString()
                      : "Never"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 border-b border-zinc-100 pb-6 last:border-0 last:pb-0">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
                  <Activity className="h-6 w-6 text-zinc-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-500">Last Analysis</p>
                  <p className="text-base font-semibold text-zinc-900">
                    {new Date(dashboard.lastAnalysisTime).toLocaleString()}
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default DashboardPage;