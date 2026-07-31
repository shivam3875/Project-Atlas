import type { Feature } from "./Feature";
import type { FeatureMember } from "./FeatureMember";
import type { FeatureRelation } from "./FeatureRelation";

export interface FeatureGraph {
  projectId: string;
  generatedAt: Date;

  features: Feature[];
  members: FeatureMember[];
  relations: FeatureRelation[];
}