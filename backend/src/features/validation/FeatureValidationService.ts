import type { ProjectKnowledge } from "../../Knowledge/models";

interface ScoredCandidate {
  name: string;
  displayName: string;
  entityIds: Set<string>;
  totalScore: number;
}

// Generic/noise names that should never become features regardless of signal strength
const BLOCKLIST = new Set([
  "utils", "util", "common", "shared", "helpers", "helper",
  "components", "constants", "config", "types", "lib", "misc",
  "core", "base",
]);

export class FeatureValidationService {
  static validate(
    candidates: ScoredCandidate[],
    knowledge: ProjectKnowledge
  ): ScoredCandidate[] {
    return candidates.filter((candidate) => {
      // Rule 1: hard blocklist — generic utility names are never real features
      if (BLOCKLIST.has(candidate.name)) {
        console.log(`[FeatureValidation] Rejected (blocklist): ${candidate.displayName}`);
        return false;
      }

      // Rule 2: minimum structural evidence —
      // 1 route OR 1 controller OR 2+ services
      const routeCount = this.countByType(candidate.entityIds, knowledge.routes);
      const controllerCount = this.countControllers(candidate.entityIds, knowledge);
      const serviceCount = this.countByType(candidate.entityIds, knowledge.services);

      const hasMinimumEvidence =
        routeCount >= 1 || controllerCount >= 1 || serviceCount >= 2;

      if (!hasMinimumEvidence) {
        console.log(
          `[FeatureValidation] Rejected (insufficient evidence): ${candidate.displayName} ` +
          `(routes=${routeCount}, controllers=${controllerCount}, services=${serviceCount})`
        );
        return false;
      }

      // Rule 3: minimum confidence score — filters out weak single-signal candidates
      const MIN_SCORE = 8;
      if (candidate.totalScore < MIN_SCORE) {
        console.log(
          `[FeatureValidation] Rejected (low score): ${candidate.displayName} (score=${candidate.totalScore})`
        );
        return false;
      }

      console.log(`[FeatureValidation] Accepted: ${candidate.displayName}`);
      return true;
    });
  }

  private static countByType(
    entityIds: Set<string>,
    entities: { id: string }[]
  ): number {
    return entities.filter((e) => entityIds.has(e.id)).length;
  }

  private static countControllers(
    entityIds: Set<string>,
    knowledge: ProjectKnowledge
  ): number {
    return knowledge.classes.filter(
      (c) => entityIds.has(c.id) && c.name.toLowerCase().includes("controller")
    ).length;
  }
}