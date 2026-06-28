
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { getFileAnalysis, getDocContent } from "../../services/projectApi";
import { 
  X, 
  GitBranch,
  Layers,
  Loader2,
} from "lucide-react";

interface NodeDetailPanelProps {
  nodeId: string | null;
  projectId: string;
  onClose: () => void;
}

type Tab = "summary" | "methods" | "dependencies" | "documentation";

const NodeDetailPanel = ({
  nodeId,
  projectId,
  onClose,
}: NodeDetailPanelProps) => {
  const [analysis, setAnalysis] = useState<any>(null);
  const [docContent, setDocContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("summary");

  useEffect(() => {
    if (!nodeId) return;
    setActiveTab("summary");
    fetchData(nodeId);
  }, [nodeId]);

  const fetchData = async (filePath: string) => {
    setLoading(true);
    setAnalysis(null);
    setDocContent(null);

    try {
      const [analysisData, doc] = await Promise.allSettled([
        getFileAnalysis(projectId, filePath),
        getDocContent(projectId, filePath, "file"),
      ]);

      if (analysisData.status === "fulfilled") setAnalysis(analysisData.value);
      if (doc.status === "fulfilled") setDocContent(doc.value.markdown);
    } catch {
      // handled per-request above
    } finally {
      setLoading(false);
    }
  };

  if (!nodeId) return null;

  const fileName = nodeId.split("/").pop() ?? nodeId;

  const TABS: { id: Tab; label: string }[] = [
    { id: "summary", label: "Summary" },
    { id: "methods", label: "Methods" },
    { id: "dependencies", label: "Deps" },
    { id: "documentation", label: "Docs" },
  ];

  return (
    <div className="absolute right-0 top-0 z-10 flex h-full w-[400px] flex-col border-l border-zinc-200 bg-white shadow-2xl">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-zinc-100 bg-zinc-50/50 px-6 py-5">
        <div className="flex flex-col gap-1 overflow-hidden">
          <div className="truncate text-lg font-bold text-zinc-950">{fileName}</div>
          <div className="truncate text-xs font-medium text-zinc-500">{nodeId}</div>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 px-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === tab.id
                ? "border-b-2 border-zinc-950 text-zinc-950"
                : "border-b-2 border-transparent text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading && (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading analysis...
          </div>
        )}

        {!loading && activeTab === "summary" && analysis && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Functions" value={analysis.functions?.length ?? 0} />
              <StatCard label="Classes" value={analysis.classes?.length ?? 0} />
              <StatCard label="Routes" value={analysis.routes?.length ?? 0} />
              <StatCard label="Components" value={analysis.reactComponents?.length ?? 0} />
            </div>

            {analysis.exports?.length > 0 && (
              <Section title="Exports">
                <div className="flex flex-col gap-1">
                  {analysis.exports.map((e: any, i: number) => (
                    <div key={i} className="rounded border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs font-mono text-zinc-800">
                      {e.name} <span className="text-zinc-400">({e.type})</span>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </div>
        )}

        {!loading && activeTab === "methods" && analysis && (
          <div className="flex flex-col gap-6">
            {analysis.classes?.map((cls: any) => (
              <div key={cls.name} className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                  <Layers className="h-4 w-4" /> {cls.name}
                </div>
                {cls.methods.map((m: string) => (
                  <div key={m} className="ml-6 rounded border border-zinc-100 bg-zinc-50 px-3 py-1.5 text-xs font-mono text-zinc-700">
                    {m}()
                  </div>
                ))}
              </div>
            ))}

            {analysis.functions?.map((fn: any) => (
              <div key={fn.name} className="rounded border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs font-mono text-zinc-700">
                {fn.isAsync ? "async " : ""}fn {fn.name}()
              </div>
            ))}
          </div>
        )}

        {!loading && activeTab === "dependencies" && analysis && (
          <div className="flex flex-col gap-6">
            {analysis.imports?.length > 0 && (
              <Section title="Imports">
                <div className="flex flex-col gap-1">
                  {analysis.imports.map((imp: any, i: number) => (
                    <div key={i} className="flex items-center gap-2 rounded border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs font-mono text-zinc-800">
                      <GitBranch className="h-3 w-3 text-zinc-400" />
                      {imp.name} <span className="text-zinc-400">from</span> {imp.module}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {analysis.routes?.length > 0 && (
              <Section title="Routes">
                {analysis.routes.map((r: any, i: number) => (
                  <div key={i} className="mb-2 flex items-center gap-2 rounded border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs font-mono text-zinc-800">
                    <span className="font-bold uppercase text-zinc-500">{r.method}</span> {r.path}
                  </div>
                ))}
              </Section>
            )}
          </div>
        )}

        {!loading && activeTab === "documentation" && (
          <div className="prose prose-zinc prose-sm max-w-none">
            {docContent ? (
              <ReactMarkdown>{docContent}</ReactMarkdown>
            ) : (
              <p className="text-sm text-zinc-500">No documentation generated yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// UI Helpers
const StatCard = ({ label, value }: { label: string; value: number }) => (
  <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-center">
    <div className="text-xl font-bold text-zinc-950">{value}</div>
    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-2">
    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{title}</div>
    {children}
  </div>
);

export default NodeDetailPanel;