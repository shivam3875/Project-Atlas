import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { Database, Bot, Send, ChevronRight, Hash, Link, Zap } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { askQuestion } from "../services/api";
import { LoadingSkeleton } from "../components/shared/LoadingSkeleton";
import { api } from "../services/api";

interface CollectionField {
  name: string;
  type: string;
}

interface DatabaseDoc {
  collectionId: string;
  collectionName: string;
  purpose?: string;
  businessRole?: string;
  fields: CollectionField[];
  referencedByRepositories: string[];
  referencedByServices: string[];
  commonOperations?: string[];
  bestPractices?: string[];
  featureId?: string | null;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const fetchDatabaseDocs = async (projectId: string): Promise<DatabaseDoc[]> => {
  try {
    const res = await api.get(`/${projectId}/database`); //10
    const data = res.data;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

export const DatabasePage = () => {
  const { id } = useParams();
  const [collections, setCollections] = useState<DatabaseDoc[]>([]);
  const [selected, setSelected] = useState<DatabaseDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [docLoading, setDocLoading] = useState(false);

  // Layout State: 1 = Split (Current), 2 = Main Only, 3 = Chat Only
  const [layoutMode, setLayoutMode] = useState<1 | 2 | 3>(1);

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    fetchDatabaseDocs(id)
      .then((docs) => {
        setCollections(docs);
        if (docs.length) setSelected(docs[0]);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (q?: string) => {
    const question = q ?? chatInput.trim();
    if (!question || !id) return;
    setChatInput("");
    setMessages((m) => [...m, { role: "user", content: question }]);
    setChatLoading(true);
    try {
      const contextualQ = selected
        ? `About the ${selected.collectionName} collection: ${question}`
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

      {/* ── Left: Collection list ── */}
      <div className="w-52 border-r border-white/[0.06] flex flex-col flex-shrink-0">
        <div className="h-12 border-b border-white/[0.06] flex items-center justify-between px-4 flex-shrink-0">
          <span className="text-neutral-400 text-xs font-medium uppercase tracking-widest">
            Collections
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
          {collections.length === 0 && (
            <p className="text-neutral-600 text-xs px-3 py-2">
              No collections detected. Generate docs first.
            </p>
          )}
          {collections.map((col) => {
            const active = selected?.collectionName === col.collectionName;
            return (
              <button
                key={col.collectionName}
                onClick={() => setSelected(col)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors w-full text-left"
                style={{
                  background: active ? "rgba(139,92,246,0.12)" : "transparent",
                  color: active ? "#c4b5fd" : "#6c7086",
                }}
              >
                <Database size={13} className="flex-shrink-0" />
                <span className="truncate">{col.collectionName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main: Collection detail ── */}
      <div 
        className={`overflow-auto p-8 flex-col gap-6 min-w-0 ${layoutMode === 3 ? 'hidden' : 'flex flex-1'}`}
      >
        {!selected ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            Select a collection
          </div>
        ) : docLoading ? (
          <LoadingSkeleton rows={6} />
        ) : (
          <>
            {/* Header */}
            <div>
              <div className="flex items-center gap-3 mb-1">
                <Database size={20} className="text-red-400" />
                <h1 className="text-white text-2xl font-semibold">
                  {selected.collectionName}
                </h1>
                {selected.featureId && (
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300">
                    {selected.featureId}
                  </span>
                )}
              </div>
              {selected.purpose && (
                <p className="text-neutral-400 text-sm mt-1 leading-6 max-w-2xl">
                  {selected.purpose}
                </p>
              )}
            </div>

            {/* Business Role */}
            {selected.businessRole && (
              <DBSection title="Business Role">
                <p className="text-neutral-300 text-sm leading-7">{selected.businessRole}</p>
              </DBSection>
            )}

            {/* Fields */}
            {selected.fields && selected.fields.length > 0 && (
              <DBSection title="Fields" icon={<Hash size={13} className="text-blue-400" />}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left border-b border-white/[0.06]">
                        <th className="text-neutral-500 text-xs font-medium pb-3 pr-8">Field</th>
                        <th className="text-neutral-500 text-xs font-medium pb-3">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.fields.map((field) => (
                        <tr key={field.name} className="border-b border-white/[0.04]">
                          <td className="py-2.5 pr-8">
                            <span className="text-white font-mono text-sm">{field.name}</span>
                          </td>
                          <td className="py-2.5">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full"
                              style={{ background: "#89b4fa14", color: "#89b4fa" }}
                            >
                              {field.type}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </DBSection>
            )}

            {selected.fields.length === 0 && (
              <DBSection title="Fields" icon={<Hash size={13} className="text-blue-400" />}>
                <p className="text-neutral-600 text-sm">
                  Field schema not detected. This collection may use dynamic schemas.
                </p>
              </DBSection>
            )}

            {/* Relationships — used by */}
            <div className="grid grid-cols-2 gap-4">
              <DBSection title="Used by Repositories" icon={<Link size={13} className="text-orange-400" />}>
                {selected.referencedByRepositories.length === 0 ? (
                  <p className="text-neutral-600 text-xs">None detected</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {selected.referencedByRepositories.map((r) => (
                      <div key={r} className="flex items-center gap-2">
                        <div className="size-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                        <span className="text-neutral-200 text-sm">{r}</span>
                      </div>
                    ))}
                  </div>
                )}
              </DBSection>

              <DBSection title="Used by Services" icon={<Zap size={13} className="text-green-400" />}>
                {selected.referencedByServices.length === 0 ? (
                  <p className="text-neutral-600 text-xs">None detected</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {selected.referencedByServices.map((s) => (
                      <div key={s} className="flex items-center gap-2">
                        <div className="size-1.5 rounded-full bg-green-400 flex-shrink-0" />
                        <span className="text-neutral-200 text-sm">{s}</span>
                      </div>
                    ))}
                  </div>
                )}
              </DBSection>
            </div>

            {/* Common Operations */}
            {selected.commonOperations && selected.commonOperations.length > 0 && (
              <DBSection title="Common Operations">
                <ul className="flex flex-col gap-2">
                  {selected.commonOperations.map((op, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                      <ChevronRight size={13} className="text-cyan-400 mt-0.5 flex-shrink-0" />
                      {op}
                    </li>
                  ))}
                </ul>
              </DBSection>
            )}

            {/* Best Practices */}
            {selected.bestPractices && selected.bestPractices.length > 0 && (
              <DBSection title="Best Practices">
                <ul className="flex flex-col gap-2">
                  {selected.bestPractices.map((bp, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                      <span className="text-yellow-400 flex-shrink-0 mt-0.5">·</span>
                      {bp}
                    </li>
                  ))}
                </ul>
              </DBSection>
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
            Ask about {selected?.collectionName ?? "Database"}
          </span>
        </div>

        {messages.length === 0 && selected && (
          <div className="p-3 flex flex-col gap-2">
            {[
              `What is the ${selected.collectionName} collection used for?`,
              `Which services query ${selected.collectionName}?`,
              `What are common operations on ${selected.collectionName}?`,
              `How is ${selected.collectionName} related to other collections?`,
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

        <div className="flex-1 overflow-auto p-3 flex flex-col gap-2 min-h-0">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className="text-[12px] leading-5 px-3 py-2 rounded-xl max-w-[90%] overflow-x-auto"
                style={{
                  background: msg.role === "user" ? "#7c3aed" : "#1e1e2e",
                  color: "#cdd6f4",
                  borderRadius: msg.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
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

        <div className="p-3 border-t border-white/[0.06] flex gap-2 flex-shrink-0">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder={`Ask about ${selected?.collectionName ?? "collections"}...`}
            className="flex-1 bg-neutral-900 border border-white/[0.06] rounded-xl text-white text-[12px] px-3 py-2 outline-none placeholder:text-neutral-700"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!chatInput.trim() || chatLoading}
            className="size-8 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-xl flex items-center justify-center transition-colors"
          >
            <Send size={12} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};

const DBSection = ({
  title, icon, children,
}: { title: string; icon?: React.ReactNode; children: React.ReactNode }) => (
  <div>
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-neutral-500 text-xs font-medium uppercase tracking-widest">{title}</span>
    </div>
    <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-5">{children}</div>
  </div>
);