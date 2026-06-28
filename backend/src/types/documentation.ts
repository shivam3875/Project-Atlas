export type DocumentationType = "repository" | "module" | "file" | "function";

export interface IDocumentation {
  projectId: string;
  type: DocumentationType;
  referenceId: string; // filePath for "file", functionName for "function", moduleName for "module"
  markdown: string;
  generatedAt: Date;
}


// Add to FunctionContext type in src/types/documentation.ts
export interface FunctionContext {
  functionName: string;
  parameters: string[];
  returnType: string;
  isAsync: boolean;
  isExported: boolean;
  filePath: string;
  fileName: string;
  className?: string;
  incomingDependencies: string[];
  outgoingDependencies: string[];
  sourceCode: string; // ADD THIS
}



export interface FileContext {
  filePath: string;
  fileName: string;
  fileType: string; // controller / service / repository / unknown
  functions: {
    name: string;
    parameters: string[];
    returnType: string;
    isAsync: boolean;
  }[];
  classes: {
    name: string;
    methods: string[];
    properties: string[];
  }[];
  imports: { name: string; module: string }[];
  exports: { type: string; name: string }[];
  reactComponents: {
    name: string;
    props: string[];
    hooksUsed: string[];
  }[];
  routes: {
    method: string;
    path: string;
    handlerName: string;
  }[];
  incomingDependencies: string[];
  outgoingDependencies: string[];
}

export interface ModuleContext {
  moduleName: string;
  moduleType: string;
  files: string[];
  functions: string[];
  classes: string[];
  routes: { method: string; path: string; handlerName: string }[];
  incomingDependencies: string[];
  outgoingDependencies: string[];
}

export interface RepositoryContext {
  projectName: string;
  totalFiles: number;
  totalFunctions: number;
  totalClasses: number;
  modules: string[];
  routes: { method: string; path: string }[];
  reactComponents: string[];
  technologies: string[];
  topLevelDependencies: { source: string; target: string }[];
}


export interface FileDocumentationContext {
  fileName: string;
  filePath: string;
  path: string;
  imports: { name: string; module: string }[];
  exports: { type: string; name: string }[];
  functionSummaries: string[];  // pulled from stored function docs, not raw code
  incomingDependencies: string[];
  outgoingDependencies: string[];
}