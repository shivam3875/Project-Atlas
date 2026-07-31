import type { ProjectKnowledge } from "../../Knowledge/models";
import type { FeatureSignal } from "../models/FeatureSignal";
import type { Candidate } from "../models/Candidate";

interface ScoredCandidate {
  name: string;
  displayName: string;
  entityIds: Set<string>;
  totalScore: number;
}

interface ClusteringResult {
  mergedCandidates: ScoredCandidate[];
}

export class FeatureClusteringService {
  static cluster(
    knowledge: ProjectKnowledge,
    candidates: Candidate[],
    signals: FeatureSignal[]
  ): ScoredCandidate[] {
    // Step 1: aggregate signal weight per candidate, collect entity membership
    const candidateMap = new Map<string, ScoredCandidate>();

    for (const candidate of candidates) {
      candidateMap.set(candidate.name, {
        name: candidate.name,
        displayName: candidate.displayName,
        entityIds: new Set(candidate.sources),
        totalScore: 0,
      });
    }

    for (const signal of signals) {
      const entry = candidateMap.get(signal.candidateFeature);
      if (!entry) continue;
      entry.entityIds.add(signal.entityId);
      entry.totalScore += signal.weight;
    }

    const candidateList = Array.from(candidateMap.values());

    // Step 2: build entity → candidates-it-belongs-to lookup (for overlap checks)
    const entityToCandidates = new Map<string, Set<string>>();
    for (const candidate of candidateList) {
      for (const entityId of candidate.entityIds) {
        if (!entityToCandidates.has(entityId)) {
          entityToCandidates.set(entityId, new Set());
        }
        entityToCandidates.get(entityId)!.add(candidate.name);
      }
    }

    // Step 3: merge candidates that share significant entity overlap
    // (shared routes/services/collections = same underlying feature
    // discovered via different naming signals — e.g. "Auth" and "JWT")
    const merged = this.mergeOverlappingCandidates(candidateList, knowledge);

    return merged;
  }

  private static mergeOverlappingCandidates(
    candidates: ScoredCandidate[],
    knowledge: ProjectKnowledge
  ): ScoredCandidate[] {
    const OVERLAP_THRESHOLD = 0.4; // 40%+ shared entities = same feature

    // Union-Find to group candidates that should merge
    const parent = new Map<string, string>();
    const find = (x: string): string => {
      if (!parent.has(x)) parent.set(x, x);
      if (parent.get(x) !== x) parent.set(x, find(parent.get(x)!));
      return parent.get(x)!;
    };
    const union = (a: string, b: string) => {
      const rootA = find(a);
      const rootB = find(b);
      if (rootA !== rootB) parent.set(rootA, rootB);
    };

    for (const c of candidates) parent.set(c.name, c.name);

    // Compare every pair — fine for typical candidate counts (tens, not thousands)
    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const a = candidates[i];
        const b = candidates[j];

        const overlap = this.jaccardSimilarity(a.entityIds, b.entityIds);
        const graphConnectivity = this.graphConnectivity(
          a.entityIds, b.entityIds, knowledge
        );

        if (overlap >= OVERLAP_THRESHOLD || graphConnectivity >= OVERLAP_THRESHOLD) {
          union(a.name, b.name);
        }
      }
    }

    // Group candidates by their union-find root
    const groups = new Map<string, ScoredCandidate[]>();
    for (const c of candidates) {
      const root = find(c.name);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root)!.push(c);
    }

    // Merge each group into one final candidate — keep highest-scoring name as display
    const result: ScoredCandidate[] = [];
    for (const group of groups.values()) {
      if (group.length === 1) {
        result.push(group[0]);
        continue;
      }

      const winner = group.reduce((best, c) =>
        c.totalScore > best.totalScore ? c : best
      );

      const mergedEntities = new Set<string>();
      let mergedScore = 0;
      for (const c of group) {
        c.entityIds.forEach((id) => mergedEntities.add(id));
        mergedScore += c.totalScore;
      }

      result.push({
        name: winner.name,
        displayName: winner.displayName,
        entityIds: mergedEntities,
        totalScore: mergedScore,
      });
    }

    return result;
  }

  // Jaccard similarity: |A ∩ B| / |A ∪ B| — how much two candidates' entity sets overlap
  private static jaccardSimilarity(a: Set<string>, b: Set<string>): number {
    const intersection = [...a].filter((x) => b.has(x)).length;
    const union = new Set([...a, ...b]).size;
    return union === 0 ? 0 : intersection / union;
  }

  // How densely connected are two candidates' entities in the relationship graph
  private static graphConnectivity(
    a: Set<string>,
    b: Set<string>,
    knowledge: ProjectKnowledge
  ): number {
    let connections = 0;
    const totalPossible = a.size * b.size;
    if (totalPossible === 0) return 0;

    for (const rel of knowledge.relationships) {
      const aToB = a.has(rel.sourceId) && b.has(rel.targetId);
      const bToA = b.has(rel.sourceId) && a.has(rel.targetId);
      if (aToB || bToA) connections++;
    }

    return connections / totalPossible;
  }
}