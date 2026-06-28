
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { getDocContent } from "../../services/projectApi";
import type { ReactComponent } from "../../types/component";
import { 
  Box, 
  X, 
  CheckCircle2, 
  Hexagon, 
  Settings2, 
  Layers, 
  Download, 
  Package, 
  Loader2 
} from "lucide-react";

interface ComponentDetailPanelProps {
  component: ReactComponent | null;
  projectId: string;
  onClose: () => void;
}

type Tab = "overview" | "props" | "hooks" | "documentation";

const ComponentDetailPanel = ({
  component,
  projectId,
  onClose,
}: ComponentDetailPanelProps) => {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [docMarkdown, setDocMarkdown] = useState<string | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  useEffect(() => {
    if (!component) return;
    setActiveTab("overview");
    setDocMarkdown(null);
    if (component.hasDoc) fetchDoc(component.filePath);
  }, [component?.name]);

  const fetchDoc = async (filePath: string) => {
    setDocLoading(true);
    try {
      const doc = await getDocContent(projectId, filePath, "file");
      setDocMarkdown(doc.markdown);
    } catch {
      setDocMarkdown(null);
    } finally {
      setDocLoading(false);
    }
  };

  if (!component) return null;

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "props", label: `Props (${component.props.length})` },
    { id: "hooks", label: `Hooks (${component.hooksUsed.length})` },
    { id: "documentation", label: "Docs" },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden border-l border-zinc-200 bg-white text-zinc-950 shadow-sm">
      
      {/* Header */}
      <div className="flex items-start justify-between border-b border-zinc-200 bg-zinc-50/50 px-6 py-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Box className="h-5 w-5 text-zinc-700" />
            <span className="text-xl font-bold tracking-tight text-zinc-950">
              {component.name}
            </span>
          </div>
          <div className="text-xs font-medium text-zinc-500">
            {component.filePath}
          </div>
          <div className="mt-1 flex gap-2">
            <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
              {component.type}
            </span>
            {component.hasDoc && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900 bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                <CheckCircle2 className="h-3 w-3" />
                DOCUMENTED
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-zinc-200 bg-zinc-50/50 px-6 pt-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 text-sm font-semibold transition-all ${
              activeTab === tab.id
                ? "border-b-2 border-zinc-950 text-zinc-950"
                : "border-b-2 border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        
        {activeTab === "overview" && (
          <div className="mx-auto max-w-3xl flex flex-col gap-8">
            
            {/* Quick stats */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Props", value: component.props.length },
                { label: "Hooks", value: component.hooksUsed.length },
                { label: "JSX Tags", value: component.jsxElements.length },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
                  <div className="text-2xl font-bold tracking-tight text-zinc-950">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {/* JSX elements */}
            {component.jsxElements.length > 0 && (
              <Section title="JSX Elements" icon={Layers}>
                <div className="flex flex-wrap gap-2">
                  {component.jsxElements.map((el) => (
                    <span 
                      key={el} 
                      className="rounded border border-zinc-200 bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-900 font-mono shadow-sm"
                    >
                      &lt;{el}&gt;
                    </span>
                  ))}
                </div>
              </Section>
            )}

            {/* Used by */}
            {component.usedBy.length > 0 && (
              <Section title="Used By" icon={Download}>
                <div className="flex flex-wrap gap-2">
                  {component.usedBy.map((u) => (
                    <Chip key={u}>{u}</Chip>
                  ))}
                </div>
              </Section>
            )}

            {/* Dependencies */}
            {component.dependencies.length > 0 && (
              <Section title="Imports" icon={Package}>
                <div className="flex flex-wrap gap-2">
                  {component.dependencies.map((d) => (
                    <Chip key={d}>{d}</Chip>
                  ))}
                </div>
              </Section>
            )}
          </div>
        )}

        {activeTab === "props" && (
          <div className="mx-auto max-w-2xl">
            {component.props.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 py-12 text-center text-sm font-medium text-zinc-500">
                No props detected for this component.
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="mb-4 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {component.props.length} prop{component.props.length !== 1 ? "s" : ""} detected
                </div>
                <div className="flex flex-col gap-2">
                  {component.props.map((prop) => (
                    <div 
                      key={prop} 
                      className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <Hexagon className="h-4 w-4 text-zinc-400" strokeWidth={2.5} />
                      <span className="text-sm font-semibold text-zinc-950">{prop}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "hooks" && (
          <div className="mx-auto max-w-2xl">
            {component.hooksUsed.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 py-12 text-center text-sm font-medium text-zinc-500">
                No React hooks detected in this component.
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="mb-4 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {component.hooksUsed.length} hook{component.hooksUsed.length !== 1 ? "s" : ""} used
                </div>
                <div className="flex flex-col gap-2">
                  {component.hooksUsed.map((hook) => (
                    <div 
                      key={hook} 
                      className="flex items-center gap-4 rounded-lg border border-zinc-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-zinc-100">
                        <Settings2 className="h-5 w-5 text-zinc-700" />
                      </div>
                      <div className="flex flex-col">
                        <div className="text-sm font-bold text-zinc-950">
                          {hook}
                        </div>
                        <div className="text-xs font-medium text-zinc-500 mt-0.5">
                          {hookDescription(hook)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "documentation" && (
          <div className="mx-auto max-w-3xl">
            {docLoading && (
              <div className="flex items-center gap-3 text-sm font-medium text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin text-zinc-900" />
                Loading documentation...
              </div>
            )}
            
            {!docLoading && docMarkdown && (
              <div className="text-zinc-800">
                <ReactMarkdown
                  components={{
                    h1: ({ children }) => (
                      <h1 className="mb-4 border-b border-zinc-100 pb-2 text-2xl font-bold tracking-tight text-zinc-950">
                        {children}
                      </h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="mb-3 mt-8 text-lg font-semibold tracking-tight text-zinc-950">
                        {children}
                      </h2>
                    ),
                    p: ({ children }) => (
                      <p className="mb-4 text-sm leading-relaxed text-zinc-700">
                        {children}
                      </p>
                    ),
                    code: ({ children }) => (
                      <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] font-medium text-zinc-900">
                        {children}
                      </code>
                    ),
                    li: ({ children }) => (
                      <li className="mb-1.5 ml-5 list-disc text-sm text-zinc-700">
                        {children}
                      </li>
                    ),
                  }}
                >
                  {docMarkdown}
                </ReactMarkdown>
              </div>
            )}
            
            {!docLoading && !docMarkdown && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 py-12 text-center text-sm font-medium text-zinc-500">
                No documentation generated yet for this component.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Helpers
const hookDescription = (hook: string): string => {
  const descriptions: Record<string, string> = {
    useState: "Manages local component state",
    useEffect: "Handles side effects and lifecycle",
    useContext: "Reads from a React context",
    useRef: "Holds a mutable ref value",
    useMemo: "Memoizes an expensive computation",
    useCallback: "Memoizes a callback function",
    useReducer: "Manages complex state with a reducer",
  };
  return descriptions[hook] ?? "Custom hook";
};

const Section = ({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col">
    <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
      <Icon className="h-4 w-4 shrink-0" />
      {title}
    </div>
    {children}
  </div>
);

const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100">
    {children}
  </span>
);

export default ComponentDetailPanel;