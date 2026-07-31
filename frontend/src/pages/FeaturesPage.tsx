import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import {
  Zap, Route, Database, Box, Shield,
  GitMerge, Send, Bot, ChevronRight, Loader2,
} from "lucide-react";
import { getFeatures, getDocContent, askQuestion } from "../services/api";
import { LoadingSkeleton } from "../components/shared/LoadingSkeleton";
import type { Feature } from "../types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface FeatureDoc {
  title?: string;
  summary?: string;
  overview?: string;
  responsibilities?: string[];
  internalFlow?: { title: string; content: string }[];
  extensionGuide?: string;
  markdown?: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const METHOD_COLOR: Record<string, string> = {
  GET: "#a6e3a1", POST: "#89b4fa", PUT: "#f9e2af",
  DELETE: "#f38ba8", PATCH: "#fab387",
};

const parseRouteId = (id: string) => {
  const [method, ...rest] = id.split(":");
  return { method, path: rest.join(":") };
};

export const FeaturesPage = () => {
  const { id } = useParams();
  const [features, setFeatures] = useState<Feature[]>([]);
  const [selected, setSelected] = useState<Feature | null>(null);
  const [doc, setDoc] = useState<FeatureDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [docLoading, setDocLoading] = useState(false);

  // Layout State: 1 = Split (Current), 2 = Main Only, 3 = Chat Only
  const [layoutMode, setLayoutMode] = useState<1 | 2 | 3>(1);

  // Right panel AI chat
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    getFeatures(id)
      .then((data) => {
        const arr = Array.isArray(data) ? data : (data as any)?.features ?? [];
        setFeatures(arr);
        if (arr.length) selectFeature(arr[0]);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectFeature = async (f: Feature) => {
    setSelected(f);
    setDoc(null);
    setMessages([]);
    if (!id) return;
    setDocLoading(true);
    try {
      const d = await getDocContent(id, f.featureId, "feature");
      setDoc(d);
    } catch {
      setDoc(null);
    } finally {
      setDocLoading(false);
    }
  };

  const sendMessage = async (q?: string) => {
    const question = q ?? chatInput.trim();
    if (!question || !id) return;
    setChatInput("");
    setMessages((m) => [...m, { role: "user", content: question }]);
    setChatLoading(true);
    try {
      const contextualQ = selected
        ? `About the ${selected.name} feature: ${question}`
        : question;
      const { answer } = await askQuestion(id, contextualQ);
      setMessages((m) => [...m, { role: "assistant", content: answer }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Error: ${(err as Error).message}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) return <div className="p-8"><LoadingSkeleton rows={5} /></div>;

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: Feature list ── */}
      <div className="w-52 border-r border-white/[0.06] flex flex-col flex-shrink-0">
        <div className="h-12 border-b border-white/[0.06] flex items-center justify-between px-4 flex-shrink-0">
          <span className="text-neutral-400 text-xs font-medium uppercase tracking-widest">
            Features
          </span>
          {/* Layout Controls */}
          <div className="flex bg-neutral-900 border border-white/[0.06] rounded-md overflow-hidden">
            <button 
              onClick={() => setLayoutMode(1)} 
              className={`px-2 py-1 text-[10px] font-medium transition-colors ${layoutMode === 1 ? 'bg-purple-600/40 text-purple-300' : 'text-neutral-500 hover:bg-white/[0.06]'}`}
              title="Split View"
            >
              1
            </button>
            <button 
              onClick={() => setLayoutMode(2)} 
              className={`px-2 py-1 text-[10px] font-medium transition-colors border-l border-r border-white/[0.06] ${layoutMode === 2 ? 'bg-purple-600/40 text-purple-300' : 'text-neutral-500 hover:bg-white/[0.06]'}`}
              title="Doc View"
            >
              2
            </button>
            <button 
              onClick={() => setLayoutMode(3)} 
              className={`px-2 py-1 text-[10px] font-medium transition-colors ${layoutMode === 3 ? 'bg-purple-600/40 text-purple-300' : 'text-neutral-500 hover:bg-white/[0.06]'}`}
              title="Chat View"
            >
              3
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-2 flex flex-col gap-0.5">
          {features.length === 0 && (
            <p className="text-neutral-600 text-xs px-3 py-2">
              No features detected. Generate docs first.
            </p>
          )}
          {features.map((f) => {
            const active = selected?.featureId === f.featureId;
            return (
              <button
                key={f.featureId}
                onClick={() => selectFeature(f)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors w-full text-left"
                style={{
                  background: active ? "rgba(139,92,246,0.12)" : "transparent",
                  color: active ? "#c4b5fd" : "#6c7086",
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Zap size={13} className="flex-shrink-0" />
                  <span className="truncate">{f.name}</span>
                </div>
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 ml-1"
                  style={{ background: "#cba6f722", color: "#cba6f7" }}
                >
                  {Math.round(f.confidence * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main: Feature detail ── */}
      <div 
        className={`overflow-auto p-8 flex-col gap-6 min-w-0 ${layoutMode === 3 ? 'hidden' : 'flex flex-1'}`}
      >
        {!selected ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            Select a feature
          </div>
        ) : docLoading ? (
          <LoadingSkeleton rows={6} />
        ) : (
          <>
            {/* Header */}
            <div>
              <div className="flex items-center gap-3 mb-1">
                <Zap size={20} className="text-purple-400" />
                <h1 className="text-white text-2xl font-semibold">
                  {selected.name}
                </h1>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300">
                  {Math.round(selected.confidence * 100)}% confidence
                </span>
              </div>
              {doc?.summary && (
                <p className="text-neutral-400 text-sm mt-1 leading-6">
                  {doc.summary}
                </p>
              )}
            </div>

            {/* Overview */}
            {doc?.overview && (
              <DetailSection title="Overview">
                <p className="text-neutral-300 text-sm leading-7">{doc.overview}</p>
              </DetailSection>
            )}

            {/* Responsibilities */}
            {doc?.responsibilities && doc.responsibilities.length > 0 && (
              <DetailSection title="Responsibilities">
                <ul className="flex flex-col gap-2">
                  {doc.responsibilities.map((r, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                      <ChevronRight size={14} className="text-purple-400 mt-0.5 flex-shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </DetailSection>
            )}

            {/* Routes */}
            {selected.routes.length > 0 && (
              <DetailSection title="Routes" icon={<Route size={14} className="text-cyan-400" />}>
                <div className="flex flex-col gap-2">
                  {selected.routes.map((routeId) => {
                    const { method, path } = parseRouteId(routeId);
                    return (
                      <div key={routeId} className="flex items-center gap-3">
                        <span
                          className="text-[11px] font-bold w-14 flex-shrink-0"
                          style={{ color: METHOD_COLOR[method] ?? "#cdd6f4" }}
                        >
                          {method}
                        </span>
                        <span className="text-neutral-200 text-sm font-mono">{path}</span>
                      </div>
                    );
                  })}
                </div>
              </DetailSection>
            )}

            {/* Controllers */}
            {selected.controllers.length > 0 && (
              <DetailSection title="Controllers" icon={<Box size={14} className="text-blue-400" />}>
                <EntityList items={selected.controllers} color="#89b4fa" />
              </DetailSection>
            )}

            {/* Services */}
            {selected.services.length > 0 && (
              <DetailSection title="Services" icon={<Zap size={14} className="text-green-400" />}>
                <EntityList items={selected.services} color="#a6e3a1" />
              </DetailSection>
            )}

            {/* Repositories */}
            {selected.repositories.length > 0 && (
              <DetailSection title="Repositories" icon={<Database size={14} className="text-orange-400" />}>
                <EntityList items={selected.repositories} color="#fab387" />
              </DetailSection>
            )}

            {/* Collections */}
            {selected.collections.length > 0 && (
              <DetailSection title="Collections" icon={<Database size={14} className="text-red-400" />}>
                <EntityList items={selected.collections} color="#f38ba8" />
              </DetailSection>
            )}

            {/* Middleware */}
            {selected.middleware.length > 0 && (
              <DetailSection title="Middleware" icon={<Shield size={14} className="text-indigo-400" />}>
                <EntityList items={selected.middleware} color="#b4befe" />
              </DetailSection>
            )}

            {/* External APIs */}
            {selected.externalApis.length > 0 && (
              <DetailSection title="External APIs">
                <EntityList items={selected.externalApis} color="#eba0ac" />
              </DetailSection>
            )}

            {/* Internal Flow */}
            {doc?.internalFlow && doc.internalFlow.length > 0 && (
              <DetailSection title="Flow Diagram" icon={<GitMerge size={14} className="text-purple-400" />}>
                <div className="flex flex-col gap-4">
                  {doc.internalFlow.map((flow, i) => (
                    <div key={i}>
                      <p className="text-purple-300 text-sm font-medium mb-2">{flow.title}</p>
                      <FlowDiagram content={flow.content} />
                    </div>
                  ))}
                </div>
              </DetailSection>
            )}

            {/* Extension Guide */}
            {doc?.extensionGuide && (
              <DetailSection title="Extension Guide">
                <p className="text-neutral-300 text-sm leading-7">{doc.extensionGuide}</p>
              </DetailSection>
            )}

            {/* Fallback: no doc yet */}
            {!doc && (
              <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-6 text-center">
                <p className="text-neutral-500 text-sm">
                  Feature documentation not generated yet.
                  <br />Click <strong className="text-white">Generate</strong> in the top bar to create it.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Right Panel — AI Chat ── */}
      <div 
        className={`border-l border-white/[0.06] flex-col flex-shrink-0 bg-neutral-950 transition-all ${layoutMode === 2 ? 'hidden' : layoutMode === 3 ? 'flex flex-1 border-l-0' : 'flex w-72'}`}
      >
        <div className="h-12 border-b border-white/[0.06] flex items-center px-4 gap-2 flex-shrink-0">
          <Bot size={14} className="text-purple-400" />
          <span className="text-white text-sm font-medium">
            Ask about {selected?.name ?? "Feature"}
          </span>
        </div>

        {/* Suggestions */}
        {messages.length === 0 && selected && (
          <div className="p-3 flex flex-col gap-2">
            {[
              `How does ${selected.name} work?`,
              `What routes does ${selected.name} expose?`,
              `How do I extend ${selected.name}?`,
              `What database does ${selected.name} use?`,
            ].map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="text-left text-neutral-400 hover:text-neutral-200 text-[12px] bg-neutral-900 hover:border-white/20 border border-white/[0.06] rounded-xl px-3 py-2 transition-colors leading-5"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-auto p-3 flex flex-col gap-2 min-h-0">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              {/* <div
                className="text-[12px] leading-5 px-3 py-2 rounded-xl max-w-[90%]"
                style={{
                  background: msg.role === "user" ? "#7c3aed" : "#1e1e2e",
                  color: "#cdd6f4",
                  borderRadius: msg.role === "user"
                    ? "12px 12px 2px 12px"
                    : "12px 12px 12px 2px",
                }}
              >
                {msg.content}
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div> */}

              <div
                className="text-[12px] leading-5 px-3 py-2 rounded-xl max-w-[90%] overflow-x-auto"
                style={{
                  background: msg.role === "user" ? "#7c3aed" : "#1e1e2e",
                  color: "#cdd6f4",
                  borderRadius: msg.role === "user"
                    ? "12px 12px 2px 12px"
                    : "12px 12px 12px 2px",
                }}
              >
                {msg.role === "user" ? (
                  msg.content
                ) : (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ node, ...props }) => <h1 className="text-lg font-bold mb-2 mt-4 text-white" {...props} />,
                      h2: ({ node, ...props }) => <h2 className="text-base font-bold mb-2 mt-3 text-white" {...props} />,
                      h3: ({ node, ...props }) => <h3 className="text-sm font-bold mb-2 mt-2 text-white" {...props} />,
                      p: ({ node, ...props }) => <p className="mb-3 last:mb-0" {...props} />,
                      ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-3" {...props} />,
                      ol: ({ node, ...props }) => <ol className="list-decimal list-inside mb-3" {...props} />,
                      li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                      strong: ({ node, ...props }) => <strong className="font-semibold text-white" {...props} />,
                      table: ({ node, ...props }) => (
                        <div className="overflow-x-auto mb-3">
                          <table className="w-full text-left border-collapse border border-white/10" {...props} />
                        </div>
                      ),
                      th: ({ node, ...props }) => <th className="border border-white/10 bg-white/5 px-2 py-1 font-semibold" {...props} />,
                      td: ({ node, ...props }) => <td className="border border-white/10 px-2 py-1" {...props} />,
                      code: ({ node, inline, ...props }: any) => 
                        inline ? (
                          <code className="bg-white/10 text-purple-200 rounded px-1 py-0.5 text-[11px]" {...props} />
                        ) : (
                          <pre className="bg-black/40 p-2 rounded-lg mb-3 overflow-x-auto border border-white/[0.06]">
                            <code className="text-neutral-300" {...props} />
                          </pre>
                        )
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                )}
              </div>



            </div>
          ))}
          {chatLoading && (
            <div className="flex items-center gap-1 pl-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="size-1.5 bg-neutral-600 rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-white/[0.06] flex gap-2 flex-shrink-0">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder={`Ask about ${selected?.name ?? "features"}...`}
            className="flex-1 bg-neutral-900 border border-white/[0.06] rounded-xl text-white text-[12px] px-3 py-2 outline-none placeholder:text-neutral-700"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!chatInput.trim() || chatLoading}
            className="size-8 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
          >
            <Send size={12} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── Shared sub-components ── */

const DetailSection = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div>
    <div className="flex items-center gap-2 mb-3">
      {icon}
      <span className="text-neutral-500 text-xs font-medium uppercase tracking-widest">
        {title}
      </span>
    </div>
    <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-5">
      {children}
    </div>
  </div>
);

const EntityList = ({ items, color }: { items: string[]; color: string }) => (
  <div className="flex flex-col gap-2">
    {items.map((item) => {
      const label = item.includes("::")
        ? item.split("::").pop()!
        : item.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? item;
      return (
        <div key={item} className="flex items-center gap-2">
          <div className="size-1.5 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-neutral-200 text-sm">{label}</span>
        </div>
      );
    })}
  </div>
);

const FlowDiagram = ({ content }: { content: string }) => {
  // Parse lines like "A → B → C" or "Step 1: ..."
  const steps = content
    .split(/\n|→|->/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (steps.length <= 1) {
    return <p className="text-neutral-300 text-sm leading-7">{content}</p>;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {steps.map((step, i) => (
        <div key={i} className="flex flex-col items-start">
          <div className="flex items-center gap-2 bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-2">
            <span className="size-5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] flex items-center justify-center font-bold flex-shrink-0">
              {i + 1}
            </span>
            <span className="text-neutral-200 text-sm">{step}</span>
          </div>
          {i < steps.length - 1 && (
            <div className="w-px h-3 bg-neutral-700 ml-[22px]" />
          )}
        </div>
      ))}
    </div>
  );
};