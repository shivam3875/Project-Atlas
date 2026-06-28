import path from "path";
import Project from "../../models/Project";
import FileModel from "../../models/File";
import { ASTAnalyzer } from "../../analyzers/ast/ASTAnalyzer";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import type { FileAnalysis } from "../../types/analysis";
import { buildDependencyGraph } from "../graph/buildDependencyGraph";
import { DependencyEdgeRepository } from "../../repositories/DependencyEdgeRepository";


const ANALYZABLE_EXTENSIONS = ["ts", "tsx", "js", "jsx"];

interface AnalysisSummary {
  totalFiles: number;
  analyzed: number;
  skipped: number;
  failed: number;
}

export const runProjectAnalysis = async (projectId: string): Promise<AnalysisSummary> => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new Error("Project not found");
  }

  if (!project.localPath) {
    throw new Error("Project has no localPath — repository must be cloned first");
  }

  project.status = "analyzing";
  await project.save();

  const files = await FileModel.find({ projectId });
  const analyzer = new ASTAnalyzer();

  const results: FileAnalysis[] = [];
  let skipped = 0;
  let failed = 0;

  try {
    // Phase 1: analyze every file in memory — no DB writes yet
    for (const file of files) {
      if (!ANALYZABLE_EXTENSIONS.includes(file.extension)) {
        skipped++;
        continue;
      }

      const absolutePath = path.join(project.localPath, file.path);

      try {
        const result = analyzer.analyzeFile(absolutePath);
        result.path = file.path; // ADD THIS — store relative path, not absolute
        results.push(result);
      } catch (err) {
        console.error(`Failed to analyze ${file.path}:`, (err as Error).message);
        failed++;
      }
    }

    // Phase 2: persist everything in one batch
    await FileAnalysisRepository.deleteProjectAnalysis(project._id);
    await FileAnalysisRepository.bulkInsert(project._id, results);

    // Phase 3: build dependency graph from the same in-memory results, store it
    const edges = buildDependencyGraph(results);
    await DependencyEdgeRepository.deleteProjectEdges(project._id);
    await DependencyEdgeRepository.bulkInsert(project._id, edges);

    project.status = "completed";
    await project.save();
  } catch (err) {
    project.status = "failed";
    await project.save();
    throw err;
  }

  return {
    totalFiles: files.length,
    analyzed: results.length,
    skipped,
    failed,
  };
};