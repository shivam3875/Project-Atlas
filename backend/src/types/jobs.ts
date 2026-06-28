export interface FunctionDocJob {
  projectId: string;
  filePath: string;
  functionName: string;
  parentClassName?: string;
}

export interface FileDocJob {
  projectId: string;
  filePath: string;
}

export interface SubsystemDocJob {
  projectId: string;
  subsystemName: string;
  displayName: string;
  parentFolder: string;
  filePaths: string[];
}

export interface ModuleDocJob {
  projectId: string;
  moduleName: string;
  subsystemNames: string[];
}

export interface RepositoryDocJob {
  projectId: string;
  docType: "readme" | "architecture" | "api" | "developer-guide";
}