export interface FunctionEntity {
  id: string; // `${filePath}::${functionName}`
  name: string;
  filePath: string;
  className?: string; // present if this is a class method
  parameters: string[];
  returnType: string;
  isAsync: boolean;
  isExported: boolean;
}