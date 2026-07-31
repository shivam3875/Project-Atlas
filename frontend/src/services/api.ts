import axios, { type AxiosError } from "axios";
import type {
  Project,
  ProjectDashboard,
  GenerationProgress,
  Feature,
  ApiDoc,
  SearchResult,
  ImpactResult,
  Snapshot,
} from "../types";

export const api = axios.create({ baseURL: "http://localhost:5000/project" });

const handle = (err: unknown): never => {
  const e = err as AxiosError<{ error?: string }>;
  throw new Error(e.response?.data?.error ?? e.message);
};

// ── Projects ──────────────────────────────────────────────────────────
export const getAllProjects = () =>
  api.get<Project[]>("/").then((r) => r.data).catch(handle);//1

export const createProject = (repoUrl: string) =>
  api.post<{ project: Project; fileCount: number }>("/", { repoUrl })
    .then((r) => r.data).catch(handle);//2

export const analyzeProject = (id: string) =>
  api.post(`/${id}/analyze`).then((r) => r.data).catch(handle);//3

// ── Dashboard ─────────────────────────────────────────────────────────
export const getDashboard = (id: string) =>
  api.get<ProjectDashboard>(`/${id}/dashboard`).then((r) => r.data).catch(handle);//4

// ── Docs generation ───────────────────────────────────────────────────
export const generateDocs = (id: string) =>
  api.post<{ jobId: string; functionsEnqueued: number }>(`/${id}/docs`)
    .then((r) => r.data).catch(handle);

export const getProgress = (id: string) =>
  api.get<GenerationProgress>(`/${id}/progress`).then((r) => r.data).catch(handle);

// ── Features ──────────────────────────────────────────────────────────
export const getFeatures = (id: string) =>
  api.get<Feature[]>(`/${id}/features`).then((r) => r.data).catch(handle); //7

// ── API Explorer ──────────────────────────────────────────────────────
export const getApiExplorer = (id: string) =>
  api.get<{ routes: ApiDoc[] }>(`/${id}/api-explorer`).then((r) => r.data).catch(handle);//9

// ── Search ────────────────────────────────────────────────────────────
export const searchProject = (id: string, q: string) =>
  api.get<SearchResult[]>(`/${id}/search`, { params: { q } })
    .then((r) => r.data).catch(handle);//13

// ── AI Assistant ──────────────────────────────────────────────────────
export const askQuestion = (id: string, question: string) =>
  api.post<{ answer: string; sources: { type: string; feature: string | null }[] }>(
    `/${id}/ask`, { question }
  ).then((r) => r.data).catch(handle);//6

// ── Impact Analysis ───────────────────────────────────────────────────
export const analyzeImpact = (id: string, entityId: string, summarize = true) =>
  api.get<ImpactResult>(`/${id}/impact`, { params: { entityId, summarize } })
    .then((r) => r.data).catch(handle);//14

// ── Versions ──────────────────────────────────────────────────────────
export const listSnapshots = (id: string) =>
  api.get<Snapshot[]>(`/${id}/snapshots`).then((r) => r.data).catch(handle);//14

export const compareSnapshots = (id: string, from?: string, to?: string) =>
  api.get(`/${id}/snapshots/diff`, { params: { from, to } })
    .then((r) => r.data).catch(handle);

// ── Docs content ──────────────────────────────────────────────────────
export const getDocContent = (id: string, referenceId: string, type: string) =>
  api.get(`/${id}/docs/content`, { params: { referenceId, type } })
    .then((r) => r.data).catch(handle);//8

export const getGraph = (id: string) =>
  api.get(`/${id}/graph`).then((r) => r.data).catch(handle);//11

export const navigateEntity = (id: string, entityId: string) =>
  api.get(`/${id}/navigate`, { params: { entityId } })
    .then((r) => r.data).catch(handle); //12




export const detectArchitectureChanges = (id: string, from?: string, to?: string) =>
  api.post(`/${id}/architecture-changes`, {}, { params: { from, to } })
    .then((r) => r.data).catch(handle);

export const listArchitectureChanges = (id: string) =>
  api.get(`/${id}/architecture-changes`).then((r) => r.data).catch(handle);




export interface ArchitectureFeatureSummary {
  id: string;
  name: string;
  routeCount: number;
  serviceCount: number;
  confidence: number;
}

export interface ArchitectureLayer {
  name: string; // "Controllers" | "Services" | "Repositories" | "Components" | "Middleware"
  count: number;
  examples: string[]; // a few representative entity names
}

export interface ArchitectureOverview {
  projectName: string;
  totalFiles: number;
  features: ArchitectureFeatureSummary[];
  layers: ArchitectureLayer[];
  externalApis: { name: string; category: string; usedByFeatures: string[] }[];
  databases: { name: string; usedByFeatures: string[] }[];
  featureDependencyGraph: { source: string; target: string; relation: string }[];
}

export const getArchitecture = (id: string) =>
  api.get<ArchitectureOverview>(`/${id}/architecture`)
    .then((r) => r.data).catch(handle);//5


//     The Graph page uses the native fetch call to /navigate because that endpoint isn't in the typed API layer yet — add it to api.ts when convenient:
// tsexport const navigateEntity = (id: string, entityId: string) =>
//   api.get(`/${id}/navigate`, { params: { entityId } })
//     .then((r) => r.data).catch(handle);