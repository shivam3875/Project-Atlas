import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  GitBranch, Zap, Route, Database,
  BookOpen, User, ChevronRight, Download,
  Copy, Check,
} from "lucide-react";
import { getDocContent } from "../services/api";
import { LoadingSkeleton } from "../components/shared/LoadingSkeleton";

interface DocType {
  id: string;
  label: string;
  referenceId: string;
  type: string;
  icon: React.ElementType;
  color: string;
  description: string;
}

const DOC_TYPES: DocType[] = [
  {
    id: "architecture",
    label: "Architecture",
    referenceId: "repository:architecture",
    type: "repository",
    icon: GitBranch,
    color: "#89b4fa",
    description: "System design, layers, and dependency overview",
  },
  {
    id: "readme",
    label: "Project README",
    referenceId: "repository:readme",
    type: "repository",
    icon: BookOpen,
    color: "#cba6f7",
    description: "Project overview, tech stack, and getting started",
  },
  {
    id: "api",
    label: "API Reference",
    referenceId: "repository:api",
    type: "repository",
    icon: Route,
    color: "#89dceb",
    description: "All endpoints, request/response formats, and auth",
  },
  {
    id: "database",
    label: "Database Guide",
    referenceId: "repository:database",
    type: "repository",
    icon: Database,
    color: "#f38ba8",
    description: "Collections, schemas, indexes, and relationships",
  },
  {
    id: "developer-guide",
    label: "Developer Guide",
    referenceId: "repository:developer-guide",
    type: "repository",
    icon: User,
    color: "#a6e3a1",
    description: "Coding conventions, patterns, and how-to guides",
  },
  {
    id: "onboarding",
    label: "Onboarding",
    referenceId: "repository:onboarding",
    type: "repository",
    icon: User,
    color: "#fab387",
    description: "New developer guide — setup, structure, and first steps",
  },
];

export const DocsPage = () => {
  const { id } = useParams();
  const [selected, setSelected] = useState<DocType>(DOC_TYPES[0]);
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setContent("");
    getDocContent(id, selected.referenceId, selected.type)
      .then((d) => {
        setContent(
          d?.markdown
          ?? d?.content
          ?? "Documentation not generated yet. Click Generate in the top bar."
        );
      })
      .catch(() =>
        setContent("Documentation not generated yet. Click Generate in the top bar.")
      )
      .finally(() => setLoading(false));
  }, [id, selected]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selected.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: Doc type list ── */}
      <div className="w-64 border-r border-white/[0.06] flex flex-col flex-shrink-0">
        <div className="h-12 border-b border-white/[0.06] flex items-center px-4 flex-shrink-0">
          <span className="text-neutral-400 text-xs font-medium uppercase tracking-widest">
            Documentation
          </span>
        </div>

        <div className="flex-1 overflow-auto p-3 flex flex-col gap-1">
          {DOC_TYPES.map((doc) => {
            const Icon = doc.icon;
            const active = selected.id === doc.id;
            return (
              <button
                key={doc.id}
                onClick={() => setSelected(doc)}
                className="flex items-start gap-3 px-3 py-3 rounded-xl text-left w-full transition-colors group"
                style={{
                  background: active ? `${doc.color}12` : "transparent",
                  border: `1px solid ${active ? `${doc.color}33` : "transparent"}`,
                }}
              >
                <div
                  className="size-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: `${doc.color}18` }}
                >
                  <Icon size={13} style={{ color: doc.color }} />
                </div>
                <div className="min-w-0">
                  <p
                    className="text-[13px] font-medium leading-5"
                    style={{ color: active ? doc.color : "#a6adc8" }}
                  >
                    {doc.label}
                  </p>
                  <p className="text-neutral-600 text-[11px] leading-4 mt-0.5 truncate">
                    {doc.description}
                  </p>
                </div>
                {active && (
                  <ChevronRight size={13} style={{ color: doc.color }} className="flex-shrink-0 mt-1 ml-auto" />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend note */}
        <div className="p-4 border-t border-white/[0.06]">
          <p className="text-neutral-700 text-[11px] leading-4">
            Documentation is generated from your codebase knowledge graph, not written manually.
          </p>
        </div>
      </div>

      {/* ── Main: Content viewer ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Toolbar */}
        <div className="h-12 border-b border-white/[0.06] flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-2">
            <selected.icon size={14} style={{ color: selected.color }} />
            <span className="text-white text-sm font-medium">{selected.label}</span>
            <span className="text-neutral-600 text-xs ml-2">{selected.description}</span>
          </div>

          {content && content.length > 50 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-300 text-xs border border-white/[0.06] hover:border-white/20 rounded-lg px-3 py-1.5 transition-colors"
              >
                {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-300 text-xs border border-white/[0.06] hover:border-white/20 rounded-lg px-3 py-1.5 transition-colors"
              >
                <Download size={12} />
                .md
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="p-8">
              <LoadingSkeleton rows={10} />
            </div>
          ) : content.startsWith("Documentation not") ? (
            /* Not generated state */
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
              <div
                className="size-14 rounded-2xl flex items-center justify-center"
                style={{ background: `${selected.color}18` }}
              >
                <selected.icon size={22} style={{ color: selected.color }} />
              </div>
              <div>
                <p className="text-neutral-300 text-sm font-medium">{selected.label} not generated yet</p>
                <p className="text-neutral-600 text-xs mt-1 max-w-xs">
                  Click <strong className="text-white">Generate</strong> in the top bar to create this documentation from your codebase.
                </p>
              </div>
            </div>
          ) : (
            /* Rendered markdown content */
            <div className="p-8 max-w-4xl">
              <MarkdownRenderer content={content} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Minimal markdown renderer ─────────────────────────────────────── */
const MarkdownRenderer = ({ content }: { content: string }) => {
  const lines = content.split("\n");

  return (
    <div className="flex flex-col gap-0">
      {lines.map((line, i) => {
        // H1
        if (line.startsWith("# ")) {
          return (
            <h1 key={i} className="text-white text-2xl font-semibold tracking-tight mt-2 mb-4">
              {line.slice(2)}
            </h1>
          );
        }
        // H2
        if (line.startsWith("## ")) {
          return (
            <h2 key={i} className="text-white text-lg font-semibold mt-7 mb-3 pt-4 border-t border-white/[0.06]">
              {line.slice(3)}
            </h2>
          );
        }
        // H3
        if (line.startsWith("### ")) {
          return (
            <h3 key={i} className="text-neutral-200 text-base font-medium mt-5 mb-2">
              {line.slice(4)}
            </h3>
          );
        }
        // Code block start/end
        if (line.startsWith("```")) {
          return <div key={i} className="h-0" />;
        }
        // Bullet
        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={i} className="flex items-start gap-2 py-0.5">
              <div className="size-1.5 rounded-full bg-neutral-600 flex-shrink-0 mt-2" />
              <span className="text-neutral-300 text-[14px] leading-7">
                {renderInline(line.slice(2))}
              </span>
            </div>
          );
        }
        // Numbered list
        const numMatch = line.match(/^(\d+)\. (.+)/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-3 py-0.5">
              <span className="text-neutral-600 text-sm font-mono w-5 flex-shrink-0 text-right mt-0.5">
                {numMatch[1]}.
              </span>
              <span className="text-neutral-300 text-[14px] leading-7">
                {renderInline(numMatch[2])}
              </span>
            </div>
          );
        }
        // Empty line
        if (!line.trim()) {
          return <div key={i} className="h-2" />;
        }
        // Paragraph
        return (
          <p key={i} className="text-neutral-300 text-[14px] leading-7">
            {renderInline(line)}
          </p>
        );
      })}
    </div>
  );
};

const renderInline = (text: string): React.ReactNode => {
  // Bold
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="text-white font-medium">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="text-purple-300 bg-purple-500/10 px-1.5 py-0.5 rounded text-[13px] font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
};