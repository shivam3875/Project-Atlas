export type SignalReason =
  | "ROUTE_PREFIX"
  | "CONTROLLER_NAME"
  | "SERVICE_NAME"
  | "REPOSITORY_NAME"
  | "COMPONENT_NAME"
  | "MIDDLEWARE_NAME"
  | "COLLECTION_NAME"
  | "EXTERNAL_API_NAME"
  | "DEPENDENCY_REINFORCEMENT";

export interface FeatureSignal {
  entityId: string;
  candidateFeature: string; // normalized candidate name
  weight: number;
  reason: SignalReason;
}