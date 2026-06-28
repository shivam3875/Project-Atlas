import { useState } from "react";
import type { DocTreeNode as DocTreeNodeType } from "../../types/docs";
import {
  ChevronDown,
  ChevronRight,
  Dot,
  FolderGit2,
  Package,
  FileText,
  Zap,
} from "lucide-react";

interface DocTreeNodeProps {
  node: DocTreeNodeType;
  level?: number;
  selectedId: string | null;
  onSelect: (node: DocTreeNodeType) => void;
}

// Swapped emojis for Lucide icons to maintain the B&W aesthetic
const TYPE_CONFIG: Record<string, { icon: React.ElementType }> = {
  repository: { icon: FolderGit2 },
  subsystem: { icon: Package },
  file: { icon: FileText },
  function: { icon: Zap },
};

const DocTreeNode = ({
  node,
  level = 0,
  selectedId,
  onSelect,
}: DocTreeNodeProps) => {
  const [expanded, setExpanded] = useState(level === 0);
  const hasChildren = node.children.length > 0;
  const isSelected = selectedId === node.id;
  
  // Default to FileText if the type isn't found
  const config = TYPE_CONFIG[node.type] || { icon: FileText };
  const Icon = config.icon;

  const handleClick = () => {
    if (hasChildren) setExpanded((prev) => !prev);
    if (node.hasDoc) onSelect(node);
  };

  return (
    <div className="flex flex-col">
      <div
        onClick={handleClick}
        className={`
          group flex items-center gap-2 py-1.5 pr-2 select-none transition-colors
          ${node.hasDoc || hasChildren ? "cursor-pointer" : "cursor-default"}
          ${isSelected ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"}
        `}
        // Keeping paddingLeft as an inline style is the standard Tailwind approach 
        // for recursive trees to prevent generating infinite utility classes.
        style={{ paddingLeft: `${level * 16 + 8}px` }}
      >
        {/* Expand arrow / Bullet */}
        <div className="flex w-4 shrink-0 items-center justify-center">
          {hasChildren ? (
            expanded ? (
              <ChevronDown className={`h-4 w-4 ${isSelected ? "text-white" : "text-zinc-500 group-hover:text-zinc-900"}`} strokeWidth={2} />
            ) : (
              <ChevronRight className={`h-4 w-4 ${isSelected ? "text-white" : "text-zinc-500 group-hover:text-zinc-900"}`} strokeWidth={2} />
            )
          ) : (
            <Dot className={`h-5 w-5 ${isSelected ? "text-zinc-400" : "text-zinc-300"}`} strokeWidth={3} />
          )}
        </div>

        {/* Icon */}
        <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={2} />

        {/* Name */}
        <span className="flex-1 truncate text-[13px] font-medium tracking-wide">
          {node.name}
        </span>

        {/* Doc status dot */}
        <div
          className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
            node.hasDoc
              ? isSelected
                ? "bg-white"
                : "bg-zinc-900"
              : isSelected
              ? "bg-zinc-800"
              : "bg-zinc-200 group-hover:bg-zinc-300"
          }`}
          aria-label={node.hasDoc ? "Has documentation" : "No documentation"}
        />
      </div>

      {expanded && (
        <div className="flex flex-col">
          {node.children.map((child) => (
            <DocTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default DocTreeNode;