import type { ProjectKnowledge } from "../../Knowledge/models";
import type { FeatureSignal } from "../models/FeatureSignal";

const REINFORCEMENT_FACTOR = 0.5; // each hop carries 50% of the source weight
const MAX_ITERATIONS = 3; // limits propagation distance — prevents whole-graph bleed
const MIN_PROPAGATED_WEIGHT = 1; // signals below this are noise, discard

export class DependencyReinforcementService {
  static reinforce(
    knowledge: ProjectKnowledge,
    baseSignals: FeatureSignal[]
  ): FeatureSignal[] {
    // Step 1: build adjacency list from relationships (undirected —
    // connection itself is the evidence, not direction)
    const adjacency = new Map<string, Set<string>>();

    const addEdge = (a: string, b: string) => {
      if (!adjacency.has(a)) adjacency.set(a, new Set());
      if (!adjacency.has(b)) adjacency.set(b, new Set());
      adjacency.get(a)!.add(b);
      adjacency.get(b)!.add(a);
    };

    for (const rel of knowledge.relationships) {
      addEdge(rel.sourceId, rel.targetId);
    }

    // Step 2: aggregate base signal weight per entity, per candidate feature
    // entityId -> candidateFeature -> weight
    const entityScores = new Map<string, Map<string, number>>();

    const addScore = (entityId: string, feature: string, weight: number) => {
      if (!entityScores.has(entityId)) entityScores.set(entityId, new Map());
      const featureMap = entityScores.get(entityId)!;
      featureMap.set(feature, (featureMap.get(feature) ?? 0) + weight);
    };

    for (const signal of baseSignals) {
      addScore(signal.entityId, signal.candidateFeature, signal.weight);
    }

    // Step 3: propagate scores along graph edges, decaying each hop —
    // similar in spirit to PageRank's iterative spreading
    const reinforcedSignals: FeatureSignal[] = [...baseSignals];

    let frontier = new Map(entityScores); // current iteration's score state

    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
      const nextFrontier = new Map<string, Map<string, number>>();

      for (const [entityId, featureScores] of frontier.entries()) {
        const neighbors = adjacency.get(entityId);
        if (!neighbors) continue;

        for (const [feature, weight] of featureScores.entries()) {
          const propagatedWeight = weight * REINFORCEMENT_FACTOR;
          if (propagatedWeight < MIN_PROPAGATED_WEIGHT) continue;

          for (const neighborId of neighbors) {
            // Record the reinforced signal
            reinforcedSignals.push({
              entityId: neighborId,
              candidateFeature: feature,
              weight: propagatedWeight,
              reason: "DEPENDENCY_REINFORCEMENT", // new reason, see below
            });

            // Carry forward for next iteration (further propagation, weaker still)
            if (!nextFrontier.has(neighborId)) nextFrontier.set(neighborId, new Map());
            const nf = nextFrontier.get(neighborId)!;
            nf.set(feature, (nf.get(feature) ?? 0) + propagatedWeight);
          }
        }
      }

      frontier = nextFrontier;
      if (frontier.size === 0) break; // propagation has died out, stop early
    }

    return reinforcedSignals;
  }
}