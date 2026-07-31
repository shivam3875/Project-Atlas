export type ChangeOperation = "added" | "removed" | "modified";

export interface EntityChange {
  operation: ChangeOperation;
  entityId: string;
  name: string;
  details?: string;
}

export interface DependencyChange {
  operation: ChangeOperation;
  source: string;
  target: string;
  relationshipType?: string;
}

export interface ArchitectureChangeset {
  projectId: string;
  fromVersion: number;
  toVersion: number;
  fromCommit: string;
  toCommit: string;
  generatedAt: Date;

  features: EntityChange[];
  routes: EntityChange[];
  services: EntityChange[];
  repositories: EntityChange[];
  collections: EntityChange[];
  externalApis: EntityChange[];
  dependencies: DependencyChange[];

  summary: {
    totalChanges: number;
    breakingChanges: number;
    isBreaking: boolean;
    addedCount: number;
    removedCount: number;
    modifiedCount: number;
  };

  aiSummary?: string;
}