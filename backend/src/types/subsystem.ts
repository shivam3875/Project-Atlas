export interface Subsystem {
  name: string;
  displayName: string;
  files: string[];
  parentFolder: string;
}

export interface SubsystemDocumentationContext {
  subsystemName: string;
  parentFolder: string;
  files: string[];
  fileSummaries: string[];
  internalComponents: string[];
  routes: { method: string; path: string; handlerName: string }[];
  incomingDependencies: string[];
  outgoingDependencies: string[];
}