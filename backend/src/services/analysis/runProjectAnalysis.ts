import path from "path";
import Project from "../../models/Project";
import FileModel from "../../models/File";
import { ASTAnalyzer } from "../../analyzers/ast/ASTAnalyzer";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import type { FileAnalysis } from "../../types/analysis";
import { buildDependencyGraph } from "../graph/buildDependencyGraph";
import { DependencyEdgeRepository } from "../../repositories/DependencyEdgeRepository";
import { KnowledgeExtractionEngine } from "../../Knowledge/KnowledgeExtractionEngine";
import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureDiscoveryEngine } from "../../features/FeatureDiscoveryEngine";
import { DocumentationOrchestrator } from "../../documentation/DocumentationOrchestrator";
import { GenerationJobRepository } from "../../repositories/GenerationJobRepository";
import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";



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

    console.log("----------------------------compleate pahse 1------------------------------------");

    // Phase 2: persist everything in one batch
    await FileAnalysisRepository.deleteProjectAnalysis(project._id);
    await FileAnalysisRepository.bulkInsert(project._id, results);

    console.log("----------------------------compleate pahse 2------------------------------------");

    // Phase 3: build dependency graph from the same in-memory results, store it
    const edges = buildDependencyGraph(results);
    await DependencyEdgeRepository.deleteProjectEdges(project._id);
    await DependencyEdgeRepository.bulkInsert(project._id, edges);

    console.log("----------------------------compleate pahse 3------------------------------------");

    // phase 4 : Knowledge discovery
    // After AST analysis + dependency graph are saved:
    const knowledge = await KnowledgeExtractionEngine.extract(projectId);
    await KnowledgeRepository.saveKnowledge(knowledge);

    console.log("----------------------------compleate pahse 4------------------------------------");

    // phase 5 : Feature discovery
    // await FeatureDiscoveryEngine.discover(projectId);
    // const features = await FeatureGraphRepository.listFeatures(projectId);
    // console.log("ffffffff-==========>",features);

    console.log("----------------------------compleate pahse 5------------------------------------");

    // phase 6 : Docgeneration
    const job = await GenerationJobRepository.create(projectId);
    if(job) {await DocumentationOrchestrator.run(projectId,job._id.toString());}

    console.log("----------------------------compleate pahse 6------------------------------------");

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