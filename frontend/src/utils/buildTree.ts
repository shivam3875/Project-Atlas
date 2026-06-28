import type { FileNode } from "../types/file";
import type { TreeNode } from "../types/tree";

interface TreeBuilderNode {
  name: string;
  isFile: boolean;
  children: Map<string, TreeBuilderNode>;
}

const createNode = (name: string, isFile: boolean): TreeBuilderNode => ({
  name,
  isFile,
  children: new Map(),
});

const toTreeNode = (node: TreeBuilderNode): TreeNode => {
  const children = Array.from(node.children.values())
    .sort((a, b) => {
      if (a.isFile !== b.isFile) return a.isFile ? 1 : -1; // folders first
      return a.name.localeCompare(b.name);
    })
    .map(toTreeNode);

  return {
    name: node.name,
    isFile: node.isFile,
    ...(node.isFile ? {} : { children }),
  };
};

export const buildFileTree = (files: FileNode[]): TreeNode => {
  const root = createNode("root", false);

  for (const file of files) {
    const segments = file.path.split("/").filter(Boolean);
    let current = root;

    segments.forEach((segment, index) => {
      const isLastSegment = index === segments.length - 1;

      if (!current.children.has(segment)) {
        current.children.set(segment, createNode(segment, isLastSegment));
      }

      current = current.children.get(segment)!;
    });
  }

  return toTreeNode(root);
};