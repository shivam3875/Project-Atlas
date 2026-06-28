export interface Module {
  name: string;
  displayName: string;
  files: string[];
}


export interface ModuleDocumentationContext {
  moduleName: string;
  subsystems: string[];
  subsystemSummaries: string[];
  allComponents: string[];
  routes: { method: string; path: string }[];
  incomingDependencies: string[];
  outgoingDependencies: string[];
  technologies: string[];
}