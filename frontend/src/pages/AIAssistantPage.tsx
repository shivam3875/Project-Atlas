import { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  Send, Bot, User, Zap, Route,
  Database, Package, Sparkles, X,
} from "lucide-react";
import { askQuestion } from "../services/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Source {
  type: string;
  feature: string | null;
}

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  loading?: boolean;
}

const SUGGESTED_QUESTIONS = [
  {
    category: "Architecture",
    icon: Sparkles,
    color: "#cba6f7",
    questions: [
      "How does authentication work?",
      "What is the overall architecture?",
      "How are requests processed end to end?",
    ],
  },
  {
    category: "Features",
    icon: Zap,
    color: "#a6e3a1",
    questions: [
      "Where is JWT generated?",
      "How is payment processing implemented?",
      "How does user registration work?",
    ],
  },
  {
    category: "APIs",
    icon: Route,
    color: "#89dceb",
    questions: [
      "What APIs are available?",
      "Which routes require authentication?",
      "How do I add a new API endpoint?",
    ],
  },
  {
    category: "Database",
    icon: Database,
    color: "#f38ba8",
    questions: [
      "What database collections exist?",
      "How is the Users collection structured?",
      "Which services query MongoDB directly?",
    ],
  },
];

const SOURCE_COLOR: Record<string, string> = {
  feature: "#cba6f7",
  architecture: "#89b4fa",
  api: "#89dceb",
  database: "#f38ba8",
};

let msgCounter = 0;

export const AIAssistantPage = () => {
  const { id } = useParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSources, setSelectedSources] = useState<Source[] | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (question?: string) => {
    const q = question ?? input.trim();
    if (!q || !id || isLoading) return;
    setInput("");
    setSelectedSources(null);

    const userMsg: Message = { id: ++msgCounter, role: "user", content: q };
    const loadingMsg: Message = { id: ++msgCounter, role: "assistant", content: "", loading: true };

    setMessages((m) => [...m, userMsg, loadingMsg]);
    setIsLoading(true);

    try {
      const { answer, sources } = await askQuestion(id, q);
      setMessages((m) =>
        m.map((msg) =>
          msg.id === loadingMsg.id
            ? { ...msg, content: answer, sources, loading: false }
            : msg
        )
      );
    } catch (err) {
      setMessages((m) =>
        m.map((msg) =>
          msg.id === loadingMsg.id
            ? {
                ...msg,
                content: `I couldn't find an answer. ${(err as Error).message}`,
                loading: false,
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setSelectedSources(null);
  };

  const showSources = (sources: Source[]) => {
    setSelectedSources((prev) =>
      JSON.stringify(prev) === JSON.stringify(sources) ? null : sources
    );
  };

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: Conversation ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Header */}
        <div className="px-8 py-5 border-b border-white/[0.06] flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-white text-xl font-semibold">AI Assistant</h1>
            <p className="text-neutral-500 text-sm mt-0.5">
              Ask anything about this codebase
            </p>
          </div>
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-300 text-xs border border-white/[0.06] rounded-lg px-3 py-1.5 transition-colors"
            >
              <X size={12} /> Clear chat
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto px-8 py-6 flex flex-col gap-6 min-h-0">

          {/* Suggestions — shown when no messages */}
          {messages.length === 0 && (
            <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full">
              <div className="text-center">
                <div className="size-14 bg-purple-600/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Bot size={24} className="text-purple-400" />
                </div>
                <h2 className="text-white text-lg font-medium">
                  What would you like to know?
                </h2>
                <p className="text-neutral-500 text-sm mt-1">
                  I have full context of the codebase architecture, features, APIs, and database.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {SUGGESTED_QUESTIONS.map(({ category, icon: Icon, color, questions }) => (
                  <div
                    key={category}
                    className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon size={13} style={{ color }} />
                      <span className="text-xs font-medium" style={{ color }}>
                        {category}
                      </span>
                    </div>
                    {questions.map((q) => (
                      <button
                        key={q}
                        onClick={() => send(q)}
                        className="text-left text-neutral-400 hover:text-white text-[13px] leading-5 py-1.5 px-2 rounded-lg hover:bg-neutral-800 transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conversation */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${
                msg.role === "user" ? "flex-row-reverse ml-auto" : ""
              }`}
            >
              {/* Avatar */}
              <div
                className="size-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{
                  background: msg.role === "user" ? "#7c3aed" : "#1e1e2e",
                }}
              >
                {msg.role === "user" ? (
                  <User size={14} className="text-white" />
                ) : (
                  <Bot size={14} className="text-purple-400" />
                )}
              </div>

              {/* Bubble + sources */}
              <div className={`flex flex-col gap-2 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className="text-[14px] leading-7 px-5 py-3 max-w-2xl"
                  style={{
                    background: msg.role === "user" ? "#7c3aed" : "#1e1e2e",
                    color: "#cdd6f4",
                    borderRadius:
                      msg.role === "user"
                        ? "18px 18px 4px 18px"
                        : "18px 18px 18px 4px",
                  }}
                >
                  {msg.loading ? (
                    <div className="flex items-center gap-1.5 py-1">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="size-2 bg-neutral-500 rounded-full animate-bounce"
                          style={{ animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </div>
                  ) : (
                    // <p className="whitespace-pre-wrap">{msg.content}</p>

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

                  )}
                </div>

                {/* Source chips */}
                {msg.sources && msg.sources.length > 0 && !msg.loading && (
                  <button
                    onClick={() => showSources(msg.sources!)}
                    className="flex items-center gap-1.5 flex-wrap"
                  >
                    <span className="text-[10px] text-neutral-600">Sources:</span>
                    {msg.sources.slice(0, 4).map((s, si) => (
                      <span
                        key={si}
                        className="text-[10px] px-2 py-0.5 rounded-full border cursor-pointer transition-colors"
                        style={{
                          borderColor: `${SOURCE_COLOR[s.type] ?? "#6c7086"}44`,
                          background: `${SOURCE_COLOR[s.type] ?? "#6c7086"}11`,
                          color: SOURCE_COLOR[s.type] ?? "#6c7086",
                        }}
                      >
                        {s.type}{s.feature ? ` · ${s.feature}` : ""}
                      </span>
                    ))}
                    {msg.sources.length > 4 && (
                      <span className="text-[10px] text-neutral-700">
                        +{msg.sources.length - 4} more
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-8 py-5 border-t border-white/[0.06] flex-shrink-0">
          <div className="flex gap-3 max-w-3xl mx-auto">
            <div className="flex-1 flex items-center bg-neutral-900 border border-white/[0.08] focus-within:border-purple-500/50 rounded-2xl px-4 py-3 gap-3 transition-colors">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Ask about the codebase... (Enter to send)"
                className="flex-1 bg-transparent text-white text-[14px] outline-none placeholder:text-neutral-700"
                disabled={isLoading}
              />
            </div>
            <button
              onClick={() => send()}
              disabled={!input.trim() || isLoading}
              className="size-12 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-2xl flex items-center justify-center transition-colors flex-shrink-0"
            >
              <Send size={16} className="text-white" />
            </button>
          </div>
          <p className="text-neutral-700 text-[11px] text-center mt-2 max-w-3xl mx-auto">
            Answers are grounded in your codebase documentation. Click sources to see context.
          </p>
        </div>
      </div>

      {/* ── Right: Retrieved context panel ── */}
      {selectedSources && (
        <div className="w-80 border-l border-white/[0.06] flex flex-col flex-shrink-0 bg-neutral-950">
          <div className="h-12 border-b border-white/[0.06] flex items-center justify-between px-4 flex-shrink-0">
            <span className="text-white text-sm font-medium">Retrieved Context</span>
            <button
              onClick={() => setSelectedSources(null)}
              className="text-neutral-600 hover:text-neutral-300 transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 flex flex-col gap-3">
            <p className="text-neutral-600 text-xs">
              The AI used these sources to generate the answer
            </p>
            {selectedSources.map((source, i) => {
              const color = SOURCE_COLOR[source.type] ?? "#6c7086";
              const Icon = source.type === "feature" ? Zap
                : source.type === "api" ? Route
                : source.type === "database" ? Database
                : Package;
              return (
                <div
                  key={i}
                  className="bg-neutral-900 border border-white/[0.06] rounded-xl p-4"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="size-7 rounded-lg flex items-center justify-center"
                      style={{ background: `${color}18` }}
                    >
                      <Icon size={13} style={{ color }} />
                    </div>
                    <div>
                      <p
                        className="text-[11px] font-medium uppercase tracking-wider"
                        style={{ color }}
                      >
                        {source.type}
                      </p>
                      {source.feature && (
                        <p className="text-neutral-500 text-[11px]">{source.feature}</p>
                      )}
                    </div>
                  </div>
                  <p className="text-neutral-500 text-[11px] leading-4">
                    Documentation retrieved from the {source.type} knowledge base
                    {source.feature ? ` for the ${source.feature} feature` : ""}.
                  </p>
                </div>
              );
            })}

            {/* Trust explainer */}
            <div className="bg-neutral-900 border border-white/[0.04] rounded-xl p-4 mt-2">
              <p className="text-neutral-600 text-[11px] leading-5">
                <span className="text-neutral-400 font-medium">Why show sources?</span><br />
                The AI only uses your actual documentation — not generic training data.
                Sources tell you exactly where each answer came from.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};