export type JobStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";

export interface GenerationProgress {
  functions: { completed: number; total: number; failed: number };
  files: { completed: number; total: number; failed: number };
  subsystems: { completed: number; total: number; failed: number };
  modules: { completed: number; total: number; failed: number };
  repository: { completed: number; total: number; failed: number };
}

export interface IGenerationJob {
  projectId: string;
  status: JobStatus;
  progress: GenerationProgress;
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
}