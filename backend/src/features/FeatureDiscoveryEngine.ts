import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { CandidateGenerationService } from "./candidates/CandidateGenerationService";
import { FeatureSignalExtractor } from "./signals/FeatureSignalExtractor";
import { DependencyReinforcementService } from "./signals/DependencyReinforcementService";
import { FeatureClusteringService } from "./clustering/FeatureClusteringService";
import { FeatureValidationService } from "./validation/FeatureValidationService";
import { FeatureGraphBuilder } from "./graph/FeatureGraphBuilder";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";

export class FeatureDiscoveryEngine {
  static async discover(projectId: string): Promise<void> {
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) throw new Error("No knowledge model found — run extraction first");

    const candidates = CandidateGenerationService.generate(knowledge);
    const baseSignals = FeatureSignalExtractor.extract(knowledge);
    const allSignals = DependencyReinforcementService.reinforce(knowledge, baseSignals);
    const clustered = FeatureClusteringService.cluster(knowledge, candidates, allSignals);
    const validated = FeatureValidationService.validate(clustered, knowledge);
    const featureGraph = FeatureGraphBuilder.build(projectId, knowledge, validated);

    await FeatureGraphRepository.save(featureGraph);
  }
}