export interface ReactComponent {
  name: string;
  filePath: string;
  fileName: string;
  props: string[];
  hooksUsed: string[];
  jsxElements: string[];
  usedBy: string[];
  dependencies: string[];
  hasDoc: boolean;
  type: string;
}

export interface ComponentExplorerData {
  total: number;
  groups: Record<string, ReactComponent[]>;
  components: ReactComponent[];
}