import path from "path";
import { ASTAnalyzer } from "../../analyzers/ast/ASTAnalyzer";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../../repositories/DependencyEdgeRepository";
import { KnowledgeExtractionEngine } from "../../Knowledge/KnowledgeExtractionEngine";
import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureDiscoveryEngine } from "../../features/FeatureDiscoveryEngine";
import { SearchIndexBuilder } from "../../search/SearchIndexBuilder";
import { SearchRepository } from "../../search/SearchRepository";
import { VectorIndexBuilder } from "../../rag/VectorIndexBuilder";
import { DocumentationOrchestrator } from "../../documentation/DocumentationOrchestrator";
import { GenerationJobRepository } from "../../repositories/GenerationJobRepository";
import { LinkedRepositoryRepository } from "../../repositories/LinkedRepositoryRepository";
import Project from "../../models/Project";
import type { IncrementalAnalysisJob } from "../models/GitModels";
import { buildDependencyGraph } from "../../services/graph/buildDependencyGraph";

const ANALYZABLE_EXTENSIONS = new Set(["ts", "tsx", "js", "jsx"]);

const isAnalyzable = (filePath: string): boolean => {
  const ext = filePath.split(".").pop() ?? "";
  return ANALYZABLE_EXTENSIONS.has(ext);
};

export class IncrementalAnalysisService {
  static async run(job: IncrementalAnalysisJob): Promise<void> {
    const { projectId, changedFiles } = job;

    const project = await Project.findById(projectId);
    if (!project || !project.localPath) {
      throw new Error(`Project not found or not cloned: ${projectId}`);
    }

    console.log(`[Incremental] Starting for project: ${project.name}`);

    // ── Step 1: AST re-analysis for changed source files ──────────────
    const toReanalyze = [
      ...changedFiles.added,
      ...changedFiles.modified,
    ].filter(isAnalyzable);

    const analyzer = new ASTAnalyzer();

    for (const relativePath of toReanalyze) {
      const absolutePath = path.join(project.localPath, relativePath);

      try {
        const result = analyzer.analyzeFile(absolutePath);
        // saveAnalysis uses upsert — safe to call for both added and modified files
        await FileAnalysisRepository.saveAnalysis(projectId, result);
        console.log(`[Incremental] Re-analyzed: ${relativePath}`);
      } catch (err) {
        // A single file failure shouldn't abort the whole pipeline
        console.error(
          `[Incremental] Failed to analyze ${relativePath}:`,
          (err as Error).message
        );
      }
    }

    // ── Step 2: remove deleted files from analysis store ──────────────
    for (const removedPath of changedFiles.removed) {
      // No bulk-delete-by-path method yet — add a targeted delete
      await FileAnalysisRepository.deleteByFilePath(projectId, removedPath);
      console.log(`[Incremental] Removed analysis for: ${removedPath}`);
    }

    // ── Step 3: rebuild dependency graph ──────────────────────────────
    // Rebuilding the full graph is simpler than patching edges for changed files
    // and is still fast (pure in-memory computation over stored AST results)
    const allAnalyses = await FileAnalysisRepository.findByProject(projectId);

    // const edges = buildDependencyGraph(allAnalyses);
    const edges = buildDependencyGraph(
      allAnalyses.map((f) => ({
        path: f.filePath,
        imports: f.imports,
        exports: f.exports,
        functions: f.functions,
        classes: f.classes,
        reactComponents: f.reactComponents,
        routes: f.routes,
      }))
    );

    await DependencyEdgeRepository.deleteProjectEdges(projectId);
    await DependencyEdgeRepository.bulkInsert(projectId, edges);
    console.log(`[Incremental] Dependency graph rebuilt: ${edges.length} edges`);

    // ── Step 4: knowledge model update ────────────────────────────────
    const knowledge = await KnowledgeExtractionEngine.extract(projectId);
    await KnowledgeRepository.saveKnowledge(knowledge);
    console.log("[Incremental] Knowledge model updated");

    // ── Step 5: feature re-discovery ──────────────────────────────────
    await FeatureDiscoveryEngine.discover(projectId);
    console.log("[Incremental] Feature discovery updated");

    // ── Step 6: rebuild search index ──────────────────────────────────
    const searchEntities = await SearchIndexBuilder.build(projectId);
    await SearchRepository.saveAll(projectId, searchEntities);
    console.log("[Incremental] Search index rebuilt");

    // ── Step 7: update documentation for affected scope ───────────────
    // Only regenerate docs for files that changed, not the entire project
    if (toReanalyze.length > 0) {
      const genJob = await GenerationJobRepository.create(projectId);
      // Run the full orchestrator scoped to this project —
      // generators internally check if docs need updating via timestamps
      setImmediate(async () => {
        await DocumentationOrchestrator.run(projectId, genJob._id.toString());
      });
    }

    // ── Step 8: rebuild vector index ──────────────────────────────────
    await VectorIndexBuilder.build(projectId);
    console.log("[Incremental] Vector index rebuilt");

    console.log(`[Incremental] Complete for project: ${project.name}`);
  }
}