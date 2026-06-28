export interface TreeNode {
  name: string;
  isFile: boolean;
  children?: TreeNode[];
}