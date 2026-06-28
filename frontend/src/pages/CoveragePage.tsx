
import { useDocumentationCoverage } from "../hooks/useDocumentationCoverage";
import CoverageRing from "../components/coverage/CoverageRing";
import CoverageRow from "../components/coverage/CoverageRow";
import { useProjectId } from "../hooks/useProjectId";
import { 
  Loader2, 
  AlertCircle, 
  Zap, 
  FileText, 
  Clock, 
  CheckCircle2, 
  Activity,
  FileCode2,
  FileJson,
  Code2,
  Layers,
  GitMerge,
  LayoutTemplate
} from "lucide-react";

// Mapped grades to a grayscale/zinc palette instead of colored hexes
const getOverallGrade = (avg: number): {
  grade: string;
  label: string;
  colorClass: string;
  hex: string;
} => {
  if (avg >= 95) return { grade: "A+", label: "Excellent", colorClass: "text-zinc-950", hex: "#09090b" };
  if (avg >= 90) return { grade: "A", label: "Great", colorClass: "text-zinc-900", hex: "#18181b" };
  if (avg >= 80) return { grade: "B", label: "Good", colorClass: "text-zinc-700", hex: "#3f3f46" };
  if (avg >= 70) return { grade: "C", label: "Needs Work", colorClass: "text-zinc-500", hex: "#71717a" };
  return { grade: "D", label: "Poor", colorClass: "text-zinc-400", hex: "#a1a1aa" };
};

const CoveragePage = () => {
  const projectId = useProjectId();
  const { data, loading, error } = useDocumentationCoverage(projectId);

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-10">
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Loading coverage...</span>
      </div>
    </div>
  );

  if (error || !data) return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-10">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="h-10 w-10 text-zinc-900" />
        <div>
          <h3 className="mb-1 text-lg font-semibold text-zinc-950">Something went wrong</h3>
          <p className="text-sm text-zinc-500">{error || "Failed to load coverage data"}</p>
        </div>
      </div>
    </div>
  );

  const { stats, documentation } = data;

  const avgCoverage = Math.round(
    (documentation.functionCoverage + documentation.fileCoverage) / 2
  );

  const overall = getOverallGrade(avgCoverage);

  const coverageItems = [
    {
      label: "Functions",
      icon: Zap,
      documented: documentation.functionDocs,
      total: stats.totalFunctions,
      coverage: documentation.functionCoverage,
      color: "#18181b", // zinc-900 for the SVG stroke
    },
    {
      label: "Files",
      icon: FileText,
      documented: documentation.fileDocs,
      total: stats.analyzedFiles,
      coverage: documentation.fileCoverage,
      color: "#71717a", // zinc-500 for the SVG stroke
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 p-6 md:p-10 lg:p-12">
      <div className="mx-auto max-w-6xl">
        
        {/* Header */}
        <div className="mb-10 border-b border-zinc-200 pb-8">
          <div className="text-xs font-bold tracking-wider text-zinc-500 mb-2">
            DOCUMENTATION COVERAGE
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-zinc-950 md:text-4xl">
            {data.project.name}
          </div>
          <div className="text-sm text-zinc-500 mt-2 font-medium">
            Think code coverage — but for documentation
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left Column: Overall score + rings */}
          <div className="flex flex-col gap-6">

            {/* Overall grade card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-6">
                OVERALL COVERAGE SCORE
              </div>

              <div className={`text-7xl font-black tracking-tighter ${overall.colorClass} mb-3 leading-none`}>
                {overall.grade}
              </div>

              <div className={`text-sm font-bold tracking-wide uppercase ${overall.colorClass} mb-6`}>
                {overall.label}
              </div>

              <div className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-600">
                {avgCoverage}% average across all categories
              </div>
            </div>

            {/* Coverage rings */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm flex justify-around flex-wrap gap-5">
              {coverageItems.map((item) => (
                <CoverageRing
                  key={item.label}
                  percentage={item.coverage}
                  color={item.color}
                  label={item.label}
                />
              ))}
            </div>

            {/* Total docs generated */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm flex justify-between items-center">
              <div>
                <div className="text-xs font-bold tracking-wider text-zinc-500 mb-1">
                  TOTAL GENERATED
                </div>
                <div className="text-3xl font-bold tracking-tight text-zinc-950">
                  {documentation.totalDocs}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold tracking-wider text-zinc-500 mb-1">
                  STATUS
                </div>
                <div className="flex items-center justify-end gap-1.5 text-sm font-bold text-zinc-950">
                  {documentation.generationStatus === "COMPLETED" ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Activity className="w-4 h-4" />
                  )}
                  {documentation.generationStatus}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Detailed breakdown */}
          <div className="lg:col-span-2 flex flex-col gap-6">

            {/* Rows mapping */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-6">
                DETAILED BREAKDOWN
              </div>
              
              <div className="flex flex-col gap-4">
                {coverageItems.map((item) => (
                  <CoverageRow
                    key={item.label}
                    label={item.label}
                    // Passing the icon directly instead of an emoji
                    emoji={item.icon}
                    documented={item.documented}
                    total={item.total}
                    color={item.color}
                  />
                ))}
              </div>
            </div>

            {/* Codebase stats */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <div className="text-xs font-bold tracking-wider text-zinc-500 mb-4">
                CODEBASE STATS
              </div>

              <div className="flex flex-col">
                {[
                  { label: "Total Files", value: stats.totalFiles, icon: FileCode2 },
                  { label: "Analyzed Files", value: stats.analyzedFiles, icon: FileJson },
                  { label: "Total Functions", value: stats.totalFunctions, icon: Code2 },
                  { label: "Total Classes", value: stats.totalClasses, icon: Layers },
                  { label: "API Routes", value: stats.totalRoutes, icon: GitMerge },
                  { label: "React Components", value: stats.totalComponents, icon: LayoutTemplate },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="flex justify-between items-center py-3.5 border-b border-zinc-100 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <stat.icon className="w-4 h-4 text-zinc-400" />
                      <span className="text-sm font-medium text-zinc-600">
                        {stat.label}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-zinc-950">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Last generated footer */}
            {documentation.lastGeneratedAt && (
              <div className="bg-zinc-100 border border-zinc-200 rounded-lg p-4 flex justify-between items-center">
                <div className="flex items-center gap-2 text-zinc-500">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Last generated
                  </span>
                </div>
                <span className="text-sm font-medium text-zinc-900">
                  {new Date(documentation.lastGeneratedAt).toLocaleString()}
                </span>
              </div>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
};

export default CoveragePage;