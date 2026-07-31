// import Project from "../../models/Project";
// import { ImpactAnalysisEngine } from "../../impact/ImpactAnalysisEngine";
// import { KnowledgeExtractionEngine } from "../../Knowledge/KnowledgeExtractionEngine";
// import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
// import { FeatureDiscoveryEngine } from "../../features/FeatureDiscoveryEngine";
// import { SearchIndexBuilder } from "../../search/SearchIndexBuilder";
// import { SearchRepository } from "../../search/SearchRepository";
// import { GitChangeDetector } from "./GitChangeDetector";
// import type { GitProvider } from "../providers/GitProvider";
// import type { GitPushEvent } from "../models/GitModels";

// export class GitRepositoryService {
//   private provider: GitProvider;

//   constructor(provider: GitProvider) {
//     this.provider = provider;
//   }

//   async handlePush(event: GitPushEvent): Promise<{
//     projectName: string;
//     analyzedFiles: number;
//     affectedFeatures: string[];
//   }> {
//     // Step 1: find matching project by repo URL
//     const project = await Project.findOne({
//       repoUrl: {
//         $in: [
//           event.repositoryUrl,
//           event.repositoryUrl.replace(".git", ""),
//           event.repositoryUrl + ".git",
//         ],
//       },
//     });

//     if (!project) {
//       throw new Error(`No project found for repo: ${event.repositoryUrl}`);
//     }

//     const projectId = project._id.toString();

//     // Step 2: filter to only files worth re-analyzing
//     const analyzable = GitChangeDetector.filterAnalyzable(event.changedFiles);
//     if (analyzable.length === 0) {
//       return { projectName: project.name, analyzedFiles: 0, affectedFeatures: [] };
//     }

//     const { sourceFiles } = GitChangeDetector.classifyChanges(analyzable);

//     // Step 3: determine impact BEFORE re-analysis (fast, reads current graph)
//     const affectedFeatureNames: string[] = [];
//     for (const filePath of sourceFiles) {
//       try {
//         const impact = await ImpactAnalysisEngine.analyze(projectId, filePath);
//         impact.affectedFeatures.forEach((f) => {
//           if (!affectedFeatureNames.includes(f.featureName)) {
//             affectedFeatureNames.push(f.featureName);
//           }
//         });
//       } catch {
//         // Entity may not exist in current graph yet (new file) — ignore
//       }
//     }

//     // Step 4: incremental knowledge update
//     // Re-extract the full knowledge model and save (incremental at entity-level
//     // would require per-file AST re-parsing — full re-extraction is safer and
//     // still fast for typical repo sizes)
//     const knowledge = await KnowledgeExtractionEngine.extract(projectId);
//     await KnowledgeRepository.saveKnowledge(knowledge);

//     // Step 5: re-run feature discovery (graph has changed)
//     await FeatureDiscoveryEngine.discover(projectId);

//     // Step 6: rebuild search index
//     const searchEntities = await SearchIndexBuilder.build(projectId);
//     await SearchRepository.saveAll(projectId, searchEntities);

//     return {
//       projectName: project.name,
//       analyzedFiles: sourceFiles.length,
//       affectedFeatures: affectedFeatureNames,
//     };
//   }
// }




import path from "path";
import Project from "../../models/Project";
import { ASTAnalyzer } from "../../analyzers/ast/ASTAnalyzer";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import { DependencyEdgeRepository } from "../../repositories/DependencyEdgeRepository";
import { buildDependencyGraph } from "../../services/graph/buildDependencyGraph";
import { KnowledgeExtractionEngine } from "../../Knowledge/KnowledgeExtractionEngine";
import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureDiscoveryEngine } from "../../features/FeatureDiscoveryEngine";
import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";
import { SearchIndexBuilder } from "../../search/SearchIndexBuilder";
import { SearchRepository } from "../../search/SearchRepository";
import { VectorIndexBuilder } from "../../rag/VectorIndexBuilder";
import { ImpactAnalysisEngine } from "../../impact/ImpactAnalysisEngine";
import { DocumentationOrchestrator } from "../../documentation/DocumentationOrchestrator";
import { GenerationJobRepository } from "../../repositories/GenerationJobRepository";
import { SnapshotService } from "../../versioning/SnapshotService";
import type { GitProvider } from "../providers/GitProvider";
import type { GitPushEvent } from "../models/GitModels";

const ANALYZABLE_EXTENSIONS = new Set(["ts", "tsx", "js", "jsx"]);

const isAnalyzable = (filePath: string): boolean => {
  const ext = filePath.split(".").pop() ?? "";
  return ANALYZABLE_EXTENSIONS.has(ext);
};

export class GitRepositoryService {
  private provider: GitProvider;

  constructor(provider: GitProvider) {
    this.provider = provider;
  }

  async handlePush(event: GitPushEvent): Promise<{
    projectName: string;
    analyzedFiles: number;
    affectedFeatures: string[];
  }> {
    // Step 1: find matching project by repo URL
    const project = await Project.findOne({
      repoUrl: {
        $in: [
          event.repositoryUrl,
          event.repositoryUrl.replace(".git", ""),
          event.repositoryUrl + ".git",
        ],
      },
    });

    if (!project) {
      throw new Error(`No project found for repo: ${event.repositoryUrl}`);
    }

    if (!project.localPath) {
      throw new Error(`Project not cloned: ${project.name}`);
    }

    const projectId = project._id.toString();

    // Step 2: filter to source files only
    const toReanalyze = [
      ...event.changedFiles
        .filter((f) => f.status !== "removed")
        .map((f) => f.path),
    ].filter(isAnalyzable);

    const removedFiles = event.changedFiles
      .filter((f) => f.status === "removed")
      .map((f) => f.path);

    if (toReanalyze.length === 0 && removedFiles.length === 0) {
      return {
        projectName: project.name,
        analyzedFiles: 0,
        affectedFeatures: [],
      };
    }

    // Step 3: determine impact BEFORE re-analysis (reads current graph state)
    const affectedFeatureNames: string[] = [];
    for (const filePath of toReanalyze) {
      try {
        const impact = await ImpactAnalysisEngine.analyze(projectId, filePath);
        impact.affectedFeatures.forEach((f) => {
          if (!affectedFeatureNames.includes(f.featureName)) {
            affectedFeatureNames.push(f.featureName);
          }
        });
      } catch {
        // new file not yet in graph — ignore
      }
    }

    // Step 4: re-analyze changed source files
    const analyzer = new ASTAnalyzer();
    for (const relativePath of toReanalyze) {
      try {
        const absolutePath = path.join(project.localPath, relativePath);
        const result = analyzer.analyzeFile(absolutePath);
        await FileAnalysisRepository.saveAnalysis(projectId, result);
        console.log(`[GitRepoService] Re-analyzed: ${relativePath}`);
      } catch (err) {
        console.error(
          `[GitRepoService] Failed to analyze ${relativePath}:`,
          (err as Error).message
        );
      }
    }

    // Step 5: remove deleted files from analysis store
    for (const removedPath of removedFiles) {
      await FileAnalysisRepository.deleteByFilePath(projectId, removedPath);
      console.log(`[GitRepoService] Removed analysis for: ${removedPath}`);
    }

    // Step 6: rebuild dependency graph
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

    // Step 7: update knowledge model
    const knowledge = await KnowledgeExtractionEngine.extract(projectId);
    await KnowledgeRepository.saveKnowledge(knowledge);

    // Step 8: re-run feature discovery
    await FeatureDiscoveryEngine.discover(projectId);

    // Step 9: rebuild search index
    const searchEntities = await SearchIndexBuilder.build(projectId);
    await SearchRepository.saveAll(projectId, searchEntities);

    // Step 10: rebuild vector index
    await VectorIndexBuilder.build(projectId);

    // Step 11: regenerate documentation in background
    if (toReanalyze.length > 0) {
      const genJob = await GenerationJobRepository.create(projectId);
      setImmediate(async () => {
        try {
          await DocumentationOrchestrator.run(projectId, genJob._id.toString());

          // Step 12: create versioned snapshot after docs are generated
          await SnapshotService.createSnapshot(
            projectId,
            event.commitSha,
            event.branch
          );

          // Step 13: save commit hash on project for reference
          await Project.findByIdAndUpdate(projectId, {
            lastCommitHash: event.commitSha,
          });
        } catch (err) {
          console.error(
            "[GitRepoService] Doc generation error:",
            (err as Error).message
          );
        }
      });
    }

    console.log(
      `[GitRepoService] Push handled for ${project.name}: ` +
      `${toReanalyze.length} files re-analyzed, ` +
      `${removedFiles.length} files removed`
    );

    return {
      projectName: project.name,
      analyzedFiles: toReanalyze.length,
      affectedFeatures: affectedFeatureNames,
    };
  }
}