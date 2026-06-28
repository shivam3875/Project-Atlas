import { useState } from "react";
import type { TreeNode as TreeNodeType } from "../types/tree";

interface TreeNodeProps {
  node: TreeNodeType;
  level?: number;
}

const TreeNode = ({ node, level = 0 }: TreeNodeProps) => {
  const [expanded, setExpanded] = useState(false);
  const paddingLeft = level * 16;

  // Files: no arrow, not clickable, just rendered
  if (node.isFile) {
    return (
      <div style={{ paddingLeft }}>
        <span style={{ marginRight: 6 }}>📄</span>
        {node.name}
      </div>
    );
  }

  // Folders: clickable, toggles arrow + children visibility
  return (
    <div>
      <div
        style={{ paddingLeft, cursor: "pointer", userSelect: "none" }}
        onClick={() => setExpanded((prev) => !prev)}
      >
        <span style={{ marginRight: 6 }}>{expanded ? "▼" : "▶"}</span>
        📁 {node.name}
      </div>

      {expanded &&
        node.children?.map((child) => (
          <TreeNode key={child.name} node={child} level={level + 1} />
        ))}
    </div>
  );
};

export default TreeNode;