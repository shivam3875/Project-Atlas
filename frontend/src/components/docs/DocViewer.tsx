import ReactMarkdown from "react-markdown";
import { Loader2, FileText, Clock, Tag } from "lucide-react";
import type { DocContent } from "../../types/docs";

interface DocViewerProps {
  content: DocContent | null;
  loading: boolean;
}

const DocViewer = ({ content, loading }: DocViewerProps) => {
  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-white p-10">
        <div className="flex flex-col items-center gap-3 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-900" />
          <span className="text-sm font-medium">Loading documentation...</span>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-white p-10 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100">
          <FileText className="h-8 w-8 text-zinc-400" strokeWidth={1.5} />
        </div>
        <h3 className="mb-1 text-lg font-semibold text-zinc-900">No document selected</h3>
        <p className="text-sm text-zinc-500">Select an item from the tree to view its documentation</p>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-y-auto bg-white p-6 md:p-12">
      <div className="mx-auto max-w-4xl">
        {/* Doc metadata */}
        <div className="mb-8 flex items-center gap-4 border-b border-zinc-200 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
            <Tag className="h-3.5 w-3.5" />
            {content.type}
          </span>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
            <Clock className="h-3.5 w-3.5" />
            Generated:{" "}
            {content.generatedAt
              ? new Date(content.generatedAt).toLocaleString()
              : "unknown"}
          </span>
        </div>

        {/* Rendered markdown */}
        <div className="text-zinc-800">
          <ReactMarkdown
            components={{
              h1: ({ children }) => (
                <h1 className="mb-6 border-b border-zinc-200 pb-4 text-3xl font-bold tracking-tight text-zinc-950">
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2 className="mb-4 mt-10 text-2xl font-semibold tracking-tight text-zinc-950">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="mb-3 mt-8 text-xl font-medium tracking-tight text-zinc-900">
                  {children}
                </h3>
              ),
              code: ({ children }) => (
                <code className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] font-medium text-zinc-900">
                  {children}
                </code>
              ),
              // Using an arbitrary tailwind selector here to ensure inline code tags 
              // nested inside standard <pre> blocks drop their light background
              pre: ({ children }) => (
                <pre className="my-6 overflow-x-auto rounded-lg bg-zinc-950 p-5 font-mono text-[13px] leading-relaxed text-zinc-50 shadow-sm [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-inherit">
                  {children}
                </pre>
              ),
              li: ({ children }) => (
                <li className="ml-6 mb-1.5 list-disc leading-relaxed text-zinc-700">
                  {children}
                </li>
              ),
              strong: ({ children }) => (
                <strong className="font-semibold text-zinc-950">{children}</strong>
              ),
              p: ({ children }) => (
                <p className="mb-5 leading-relaxed text-zinc-700">{children}</p>
              ),
            }}
          >
            {content.markdown}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
};

export default DocViewer;