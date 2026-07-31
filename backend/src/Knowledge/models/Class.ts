export interface ClassEntity {
  id: string; // `${filePath}::${className}`
  name: string;
  filePath: string;
  methods: string[]; // function names, cross-reference into FunctionEntity[]
  properties: string[];
  isExported: boolean;
  extends?: string;
}