import path from "path";
import { FileAnalysisRepository } from "../../../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../../../repositories/DependencyEdgeRepository";
import type {
  FunctionContext,
  FileContext,
  ModuleContext,
  RepositoryContext,
} from "../../../types/documentation";
import type { FunctionInfo, ClassInfo } from "../../../types/analysis";
import fs from "fs";
import Project from "../../../models/Project"; //-->

export class DocumentationContextBuilder {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  // ─── helpers ──────────────────────────────────────────────────────────────

  private async getEdgeMaps(): Promise<{
    incomingMap: Map<string, string[]>;
    outgoingMap: Map<string, string[]>;
  }> {
    const edges = await DependencyEdgeRepository.findByProject(this.projectId);

    const incomingMap = new Map<string, string[]>();
    const outgoingMap = new Map<string, string[]>();

    for (const edge of edges) {
      if (!outgoingMap.has(edge.source)) outgoingMap.set(edge.source, []);
      outgoingMap.get(edge.source)!.push(edge.target);

      if (!incomingMap.has(edge.target)) incomingMap.set(edge.target, []);
      incomingMap.get(edge.target)!.push(edge.source);
    }

    return { incomingMap, outgoingMap };
  }

  private inferFileType(filePath: string): string {
    const segments = filePath.toLowerCase().split("/");
    const typeMap: Record<string, string> = {
      controllers: "controller", controller: "controller",
      services: "service",      service: "service",
      repositories: "repository", repository: "repository",
      routes: "route",          route: "route",
      components: "component",  component: "component",
      pages: "page",            page: "page",
      hooks: "hook",            hook: "hook",
    };

    for (const segment of segments) {
      if (typeMap[segment]) return typeMap[segment];
    }
    return "unknown";
  }


// In buildFunctionContext() — read actual source from disk

  async buildFunctionContext(
    filePath: string,
    fn: FunctionInfo,
    parentClass?: ClassInfo
  ): Promise<FunctionContext> {
    const { incomingMap, outgoingMap } = await this.getEdgeMaps();
    const project = await Project.findById(this.projectId);//-->

    // Read actual source file from disk

  let sourceCode = "Source code unavailable";
  try {
    const absolutePath = path.join(project!.localPath!, filePath);
    sourceCode = fs.readFileSync(absolutePath, "utf-8");
  } catch {
    sourceCode = "Source code unavailable";
  }

    return {
      functionName: fn.name,
      parameters: fn.parameters,
      returnType: fn.returnType,
      isAsync: fn.isAsync,
      isExported: fn.isExported,
      filePath,
      fileName: path.basename(filePath),
      className: parentClass?.name,
      incomingDependencies: incomingMap.get(filePath) ?? [],
      outgoingDependencies: outgoingMap.get(filePath) ?? [],
      sourceCode,
    };
  }



  // ─── buildFileContext ──────────────────────────────────────────────────────

  async buildFileContext(filePath: string): Promise<FileContext | null> {
    const analysis = await FileAnalysisRepository.findByFile(
      this.projectId,
      filePath
    );

    if (!analysis) return null;

    const { incomingMap, outgoingMap } = await this.getEdgeMaps();

    return {
      filePath,
      fileName: path.basename(filePath),
      fileType: this.inferFileType(filePath),
      functions: analysis.functions.map((fn) => ({
        name: fn.name,
        parameters: fn.parameters,
        returnType: fn.returnType,
        isAsync: fn.isAsync,
      })),
      classes: analysis.classes.map((cls) => ({
        name: cls.name,
        methods: cls.methods,
        properties: cls.properties,
      })),
      imports: analysis.imports,
      exports: analysis.exports,
      reactComponents: analysis.reactComponents.map((rc) => ({
        name: rc.name,
        props: rc.props,
        hooksUsed: rc.hooksUsed,
      })),
      routes: analysis.routes.map((r) => ({
        method: r.method,
        path: r.path,
        handlerName: r.handlerName,
      })),
      incomingDependencies: incomingMap.get(filePath) ?? [],
      outgoingDependencies: outgoingMap.get(filePath) ?? [],
    };
  }

  // ─── buildModuleContext ────────────────────────────────────────────────────

  async buildModuleContext(
    moduleName: string,
    filePaths: string[]
  ): Promise<ModuleContext> {
    const { incomingMap, outgoingMap } = await this.getEdgeMaps();

    const allFunctions: string[] = [];
    const allClasses: string[] = [];
    const allRoutes: { method: string; path: string; handlerName: string }[] = [];
    const moduleFileSet = new Set(filePaths);
    const externalIncoming = new Set<string>();
    const externalOutgoing = new Set<string>();

    for (const filePath of filePaths) {
      const analysis = await FileAnalysisRepository.findByFile(
        this.projectId,
        filePath
      );

      if (!analysis) continue;

      analysis.functions.forEach((fn) => allFunctions.push(fn.name));
      analysis.classes.forEach((cls) => allClasses.push(cls.name));
      analysis.routes.forEach((r) => allRoutes.push(r));

      // Only count cross-module deps (ignore edges within the same module)
      for (const dep of incomingMap.get(filePath) ?? []) {
        if (!moduleFileSet.has(dep)) externalIncoming.add(dep);
      }
      for (const dep of outgoingMap.get(filePath) ?? []) {
        if (!moduleFileSet.has(dep)) externalOutgoing.add(dep);
      }
    }

    return {
      moduleName,
      moduleType: this.inferFileType(filePaths[0] ?? ""),
      files: filePaths.map((f) => path.basename(f)),
      functions: allFunctions,
      classes: allClasses,
      routes: allRoutes,
      incomingDependencies: Array.from(externalIncoming),
      outgoingDependencies: Array.from(externalOutgoing),
    };
  }

  // ─── buildRepositoryContext ────────────────────────────────────────────────

  async buildRepositoryContext(projectName: string): Promise<RepositoryContext> {
    const allAnalyses = await FileAnalysisRepository.findByProject(this.projectId);
    const edges = await DependencyEdgeRepository.findByProject(this.projectId);

    const modules = new Set<string>();
    const allRoutes: { method: string; path: string }[] = [];
    const allComponents: string[] = [];
    const technologies = new Set<string>();

    let totalFunctions = 0;
    let totalClasses = 0;

    for (const analysis of allAnalyses) {
      totalFunctions += analysis.functions.length;
      totalClasses += analysis.classes.length;

      // Infer module from top-level folder
      const topFolder = analysis.filePath.split("/")[1]; // e.g. src/controllers/... → "controllers"
      if (topFolder) modules.add(topFolder);

      analysis.routes.forEach((r) =>
        allRoutes.push({ method: r.method, path: r.path })
      );
      analysis.reactComponents.forEach((rc) => allComponents.push(rc.name));

      // Infer technologies from file extensions + imports
      const ext = path.extname(analysis.filePath);
      if (ext === ".tsx" || ext === ".jsx") technologies.add("React");
      if (ext === ".ts" || ext === ".tsx") technologies.add("TypeScript");

      analysis.imports.forEach((imp) => {
        if (imp.module === "express") technologies.add("Express");
        if (imp.module === "mongoose") technologies.add("MongoDB/Mongoose");
        if (imp.module === "react") technologies.add("React");
      });
    }

    return {
      projectName,
      totalFiles: allAnalyses.length,
      totalFunctions,
      totalClasses,
      modules: Array.from(modules),
      routes: allRoutes,
      reactComponents: allComponents,
      technologies: Array.from(technologies),
      topLevelDependencies: edges.map((e) => ({
        source: path.basename(e.source),
        target: path.basename(e.target),
      })),
    };
  }
}