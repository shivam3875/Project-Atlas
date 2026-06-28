import axios, { AxiosError } from "axios";
import type { FileNode } from "../types/file";
import type { GraphData } from "../types/graph"

const api = axios.create({
  baseURL: "http://localhost:5000",
});

export const getProjectFiles = async (projectId: string): Promise<FileNode[]> => {
  try {
    const response = await api.get<FileNode[]>(`/project/${projectId}/files`);
    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;
    const message = error.response?.data?.error || error.message;
    throw new Error(`Failed to fetch project files: ${message}`);
  }
};

export default api;


export const getProjectGraph = async (projectId: string): Promise<GraphData> => {
  try {
    const response = await api.get<GraphData>(`/project/${projectId}/graph`);
    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;
    throw new Error(`Failed to fetch graph: ${error.response?.data?.error || error.message}`);
  }
};


export const getFileAnalysis = async (projectId: string, filePath: string) => {
  try {
    const response = await api.get(`/project/${projectId}/analysis/file`, {
      params: { filePath },
    });
    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;
    throw new Error(`Failed to fetch file analysis: ${error.response?.data?.error || error.message}`);
  }
};








//Frontend: src/services/projectApi.ts — add dashboard call
export interface ProjectDashboard {
  project: {
    id: string;
    name: string;
    repoUrl: string;
    status: string;
    createdAt: string;
  };
  stats: {
    totalFiles: number;
    analyzedFiles: number;
    totalFunctions: number;
    totalClasses: number;
    totalComponents: number;
    totalRoutes: number;
  };
  documentation: {
    totalDocs: number;
    functionDocs: number;
    fileDocs: number;
    functionCoverage: number;
    fileCoverage: number;
    generationStatus: string;
    lastGeneratedAt: string | null;
  };
  lastAnalysisTime: string;
  progress: any;
}

export const getProjectDashboard = async (
  projectId: string
): Promise<ProjectDashboard> => {
  try {
    const response = await api.get<ProjectDashboard>(
      `/project/${projectId}/dashboard`
    );
    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;
    throw new Error(
      `Failed to fetch dashboard: ${error.response?.data?.error || error.message}`
    );
  }
};



import type { DocTree, DocContent } from "../types/docs";

export const getDocumentationTree = async (
  projectId: string
): Promise<DocTree> => {
  const response = await api.get<DocTree>(`/project/${projectId}/docs/tree`);
  return response.data;
};

export const getDocContent = async (
  projectId: string,
  referenceId: string,
  type: string
): Promise<DocContent> => {
  const response = await api.get<DocContent>(
    `/project/${projectId}/docs/content`,
    { params: { referenceId, type } }
  );
  return response.data;
};



import type { ApiExplorerData } from "../types/api";

export const getApiExplorer = async (
  projectId: string
): Promise<ApiExplorerData> => {
  const response = await api.get<ApiExplorerData>(
    `/project/${projectId}/api-explorer`
  );
  return response.data;
};




import type { ComponentExplorerData } from "../types/component";

export const getComponentExplorer = async (
  projectId: string
): Promise<ComponentExplorerData> => {
  const response = await api.get<ComponentExplorerData>(
    `/project/${projectId}/components`
  );
  return response.data;
};





import type { GenerationProgressData } from "../hooks/useGenerationProgress";

export const getGenerationProgress = async (
  projectId: string
): Promise<GenerationProgressData> => {
  const response = await api.get<GenerationProgressData>(
    `/project/${projectId}/progress`
  );
  return response.data;
};






export const triggerDocGeneration = async (
  projectId: string
): Promise<{ jobId: string; functionsEnqueued: number }> => {
  const response = await api.post(`/project/${projectId}/docs`);
  return response.data;
};










export interface ProjectListItem {
  _id: string;
  name: string;
  repoUrl: string;
  status: string;
  createdAt: string;
}

export const getAllProjects = async (): Promise<ProjectListItem[]> => {
  const response = await api.get<ProjectListItem[]>("/project");
  return response.data;
};






export interface CreateProjectResponse {
  project: {
    _id: string;
    name: string;
    repoUrl: string;
    status: string;
    createdAt: string;
  };
  fileCount: number;
}

export const createProject = async (
  repoUrl: string
): Promise<CreateProjectResponse> => {
  try {
    const response = await api.post<CreateProjectResponse>("/project", {
      repoUrl,
    });
    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;
    throw new Error(
      `Failed to create project: ${error.response?.data?.error || error.message}`
    );
  }
};











export interface AnalyzeProjectResponse {
  message: string;
  summary: {
    totalFiles: number;
    analyzed: number;
    skipped: number;
    failed: number;
  };
}

export const analyzeProject = async (
  projectId: string
): Promise<AnalyzeProjectResponse> => {
  try {
    const response = await api.post<AnalyzeProjectResponse>(
      `/project/${projectId}/analyze`
    );

    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;

    throw new Error(
      `Failed to analyze project: ${
        error.response?.data?.error || error.message
      }`
    );
  }
};












export interface GenerateDocsResponse {
  message: string;
  jobId: string;
  filesProcessed: number;
  functionsEnqueued: number;
  statusUrl: string;
}

export const generateDocs = async (
  projectId: string
): Promise<GenerateDocsResponse> => {
  try {
    const response = await api.post<GenerateDocsResponse>(
      `/project/${projectId}/docs`
    );

    return response.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string }>;

    throw new Error(
      `Failed to generate documentation: ${
        error.response?.data?.error || error.message
      }`
    );
  }
};