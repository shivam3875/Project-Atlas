export interface DocTreeNode {
  id: string;
  name: string;
  type: "repository" | "subsystem" | "file" | "function";
  hasDoc: boolean;
  children: DocTreeNode[];
}

export interface DocTree {
  repository: DocTreeNode[];
  subsystems: DocTreeNode[];
}

export interface DocContent {
  referenceId: string;
  type: string;
  markdown: string;
  status: string;
  generatedAt: string;
}