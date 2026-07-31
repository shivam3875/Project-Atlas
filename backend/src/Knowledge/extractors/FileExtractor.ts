import type { FileEntity } from "../models/File";
import type { IFileAnalysis } from "../../models/FileAnalysis";

const inferFileType = (filePath: string): string => {
  const segments = filePath.toLowerCase().split("/");
  const typeMap: Record<string, string> = {
    controllers: "controller", controller: "controller",
    services: "service", service: "service",
    repositories: "repository", repository: "repository",
    routes: "route", route: "route",
    components: "component", component: "component",
    pages: "page", page: "page",
    hooks: "hook", hook: "hook",
    models: "model", model: "model",
    middleware: "middleware",
  };

  for (const segment of segments) {
    if (typeMap[segment]) return typeMap[segment];
  }
  return "unknown";
};

export class FileExtractor {
  static extract(analyses: IFileAnalysis[]): FileEntity[] {
    return analyses.map((analysis) => ({
      id: analysis.filePath,
      path: analysis.filePath,
      extension: analysis.filePath.split(".").pop() ?? "",
      size: 0, // not tracked at analysis level; could be joined from FileModel if needed
      fileType: inferFileType(analysis.filePath),
    }));
  }
}