// src/documentation/DocumentationOrchestrator.ts
import { KnowledgeExtractionEngine } from "../Knowledge/KnowledgeExtractionEngine";
import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { FeatureDiscoveryEngine } from "../features/FeatureDiscoveryEngine";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import { FeatureDocumentationGenerator } from "./generators/FeatureDocumentationGenerator";
import { ArchitectureDocumentationGenerator } from "./generators/ArchitectureDocumentationGenerator";
import { ApiDocumentationGenerator } from "./generators/ApiDocumentationGenerator";
import { DatabaseDocumentationGenerator } from "./generators/DatabaseDocumentationGenerator";
import { OnboardingGuideGenerator } from "./generators/OnboardingGuideGenerator";
//import { KnowledgeRepository as KR } from "../knowledge/KnowledgeRepository";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";
import { SearchIndexBuilder } from "../search/SearchIndexBuilder";
import { SearchRepository } from "../search/SearchRepository";
import { VectorIndexBuilder } from "../rag/VectorIndexBuilder";
import { SnapshotService } from "../versioning/SnapshotService";
import Project from "../models/Project";

export class DocumentationOrchestrator {
  static async run(projectId: string, jobId: string): Promise<void> {
    await GenerationJobRepository.updateStatus(jobId, "RUNNING");

    try {
      // Step 0: ensure knowledge + features exist (idempotent — safe to re-run)
      const knowledge = await KnowledgeExtractionEngine.extract(projectId);
      await KnowledgeRepository.saveKnowledge(knowledge);
      await FeatureDiscoveryEngine.discover(projectId);

      const features = await FeatureGraphRepository.listFeatures(projectId);

      // Step 1: Feature docs — one AI call per feature
      const featureGen = new FeatureDocumentationGenerator(projectId);
      for (const feature of features) {
        await featureGen.generate(feature.featureId);
      }

      console.log("----------------------------compleate pahse 6.1 ------------------------------------");

      // Step 2: Architecture doc — one AI call total
      const archGen = new ArchitectureDocumentationGenerator(projectId);
      await archGen.generate();

      console.log("----------------------------compleate pahse 6.2 ------------------------------------");

      // Step 3: API docs — one AI call per endpoint
      const apiGen = new ApiDocumentationGenerator(projectId);
    //   const freshKnowledge = await KR.loadKnowledge(projectId);
      const freshKnowledge = await KnowledgeRepository.loadKnowledge(projectId);
      for (const route of freshKnowledge?.routes ?? []) {
        await apiGen.generate(route.id);
      }

      console.log("----------------------------compleate pahse 6.3 ------------------------------------");

      // Step 4: Database docs — one AI call per collection
      const dbGen = new DatabaseDocumentationGenerator(projectId);
      for (const collection of freshKnowledge?.collections ?? []) {
        await dbGen.generate(collection.id);
      }

      console.log("----------------------------compleate pahse 6.4 ------------------------------------");

      // Step 5: Onboarding guide — one AI call, reads everything above
      const onboardingGen = new OnboardingGuideGenerator(projectId);
      await onboardingGen.generate();

      console.log("----------------------------compleate pahse 6.4 ------------------------------------");

      // Step 6: build search index — zero AI
      const searchEntities = await SearchIndexBuilder.build(projectId);
      await SearchRepository.saveAll(projectId, searchEntities);

      console.log("----------------------------compleate pahse 6.6 ------------------------------------");

      // Step 7: create vector database
      await VectorIndexBuilder.build(projectId);

      console.log("----------------------------compleate pahse 6.7 ------------------------------------");

      const project = await Project.findById(projectId);
      if (project) {
        await SnapshotService.createSnapshot(
          projectId,
          project.lastCommitHash ?? "manual",
          "main"
        );
      }

      await GenerationJobRepository.updateStatus(jobId, "COMPLETED");
    } catch (err) {
      await GenerationJobRepository.updateStatus(
        jobId, "FAILED", (err as Error).message
      );
      throw err;
    }
  }
}