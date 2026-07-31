export interface ComponentEntity {
  id: string; // `${filePath}::${componentName}`
  name: string;
  filePath: string;
  props: string[];
  hooksUsed: string[];
  jsxElements: string[];
}