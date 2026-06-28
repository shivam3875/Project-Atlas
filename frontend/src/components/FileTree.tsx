import type { FileNode } from "../types/file";
import { buildFileTree } from "../utils/buildTree";
import TreeNode from "./TreeNode";

interface FileTreeProps {
  files: FileNode[];
}

const FileTree = ({ files }: FileTreeProps) => {
  const tree = buildFileTree(files);

  return (
    <div style={{ fontFamily: "monospace", fontSize: 14, lineHeight: 1.8 }}>
      {tree.children?.map((child) => (
        <TreeNode key={child.name} node={child} />
      ))}
    </div>
  );
};

export default FileTree;