
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import MethodBadge from "./MethodBadge";
import { getDocContent } from "../../services/projectApi";
import type { ApiRoute } from "../../types/api";
import { 
  X, 
  Gamepad2, 
  Settings, 
  Database, 
  Package, 
  Globe, 
  Server, 
  CheckCircle2, 
  XCircle, 
  ArrowDown, 
  Loader2 
} from "lucide-react";

interface RouteDetailPanelProps {
  route: ApiRoute | null;
  projectId: string;
  onClose: () => void;
}

type Tab = "overview" | "chain" | "documentation";

const RouteDetailPanel = ({
  route,
  projectId,
  onClose,
}: RouteDetailPanelProps) => {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [docMarkdown, setDocMarkdown] = useState<string | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  useEffect(() => {
    if (!route) return;
    setActiveTab("overview");
    setDocMarkdown(null);
    if (route.hasDoc) fetchDoc();
  }, [route]);

  const fetchDoc = async () => {
    if (!route) return;
    setDocLoading(true);
    try {
      const doc = await getDocContent(
        projectId,
        route.controller.filePath,
        "file"
      );
      setDocMarkdown(doc.markdown);
    } catch {
      setDocMarkdown(null);
    } finally {
      setDocLoading(false);
    }
  };

  if (!route) return null;

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "chain", label: "Call Chain" },
    { id: "documentation", label: "Docs" },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white text-zinc-950 border-l border-zinc-200 shadow-sm">
      
      {/* Header */}
      <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-5 bg-zinc-50/50">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <MethodBadge method={route.method} />
            <span className="text-lg font-bold tracking-tight text-zinc-950">
              {route.path}
            </span>
          </div>
          <div className="text-xs font-medium text-zinc-500">
            Handler: <span className="font-semibold text-zinc-700">{route.handlerName}</span>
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
      <div className="flex gap-6 border-b border-zinc-200 px-6 pt-2 bg-zinc-50/50">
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
            <InfoSection title="Controller" icon={Gamepad2}>
              <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
                <div>
                  <div className="text-sm font-bold text-zinc-950">
                    {route.controller.name}
                  </div>
                  <div className="text-xs font-medium text-zinc-500 mt-0.5">
                    {route.controller.filePath}
                  </div>
                </div>
                <div>
                  <DocBadge hasDoc={route.controller.hasDoc} />
                </div>
              </div>
            </InfoSection>

            {route.services.length > 0 && (
              <InfoSection title="Services" icon={Settings}>
                <div className="flex flex-wrap gap-2">
                  {route.services.map((s) => (
                    <Chip key={s}>{s}</Chip>
                  ))}
                </div>
              </InfoSection>
            )}

            {route.repositories.length > 0 && (
              <InfoSection title="Repositories" icon={Database}>
                <div className="flex flex-wrap gap-2">
                  {route.repositories.map((r) => (
                    <Chip key={r}>{r}</Chip>
                  ))}
                </div>
              </InfoSection>
            )}

            {route.dependencies.length > 0 && (
              <InfoSection title="All Dependencies" icon={Package}>
                <div className="flex flex-wrap gap-2">
                  {route.dependencies.map((d) => (
                    <Chip key={d}>{d}</Chip>
                  ))}
                </div>
              </InfoSection>
            )}
          </div>
        )}

        {activeTab === "chain" && (
          <div className="mx-auto max-w-2xl">
            <div className="mb-8 text-sm font-medium text-zinc-500">
              Request flow through the system
            </div>

            <div className="flex flex-col">
              <ChainStep
                label="HTTP Request"
                value={`${route.method} ${route.path}`}
                icon={Globe}
              />
              <ChainArrow />
              <ChainStep
                label="Controller"
                value={route.controller.name}
                icon={Gamepad2}
              />

              {route.services.map((s) => (
                <div key={s} className="flex flex-col">
                  <ChainArrow />
                  <ChainStep
                    label="Service"
                    value={s}
                    icon={Settings}
                  />
                </div>
              ))}

              {route.repositories.map((r) => (
                <div key={r} className="flex flex-col">
                  <ChainArrow />
                  <ChainStep
                    label="Repository"
                    value={r}
                    icon={Database}
                  />
                </div>
              ))}

              <ChainArrow />
              <ChainStep
                label="Database"
                value="MongoDB"
                icon={Server}
              />
            </div>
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
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 py-12 text-center">
                <p className="text-sm font-medium text-zinc-500">
                  No documentation generated yet for this controller.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Small helpers
const InfoSection = ({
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

const DocBadge = ({ hasDoc }: { hasDoc: boolean }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold tracking-wide transition-colors ${
      hasDoc
        ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
        : "border-zinc-200 bg-zinc-50 text-zinc-500"
    }`}
  >
    {hasDoc ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
    {hasDoc ? "DOCUMENTED" : "UN-DOCUMENTED"}
  </span>
);

const ChainStep = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
}) => (
  <div className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
      <Icon className="h-5 w-5" />
    </div>
    <div className="flex flex-col">
      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        {label}
      </div>
      <div className="text-sm font-bold text-zinc-950">
        {value}
      </div>
    </div>
  </div>
);

const ChainArrow = () => (
  <div className="flex justify-center py-2 text-zinc-300">
    <ArrowDown className="h-5 w-5" strokeWidth={2.5} />
  </div>
);

export default RouteDetailPanel;