export type MembershipReason =
  | "ROUTE_PREFIX"
  | "SHARED_COLLECTION"
  | "DEPENDENCY_CLUSTER"
  | "NAMING_SIMILARITY"
  | "SHARED_MIDDLEWARE"
  | "SHARED_EXTERNAL_API";

export interface FeatureMember {
  featureId: string;
  entityId: string;
  entityType:
    | "route" | "class" | "service" | "repository"
    | "component" | "middleware" | "collection" | "externalApi";
  reason: MembershipReason;
  weight: number; // contribution strength of this signal, 0–1
}