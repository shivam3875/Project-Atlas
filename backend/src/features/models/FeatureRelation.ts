export type FeatureRelationType =
  | "USES"        // e.g. Authentication uses Notification (sends verification emails)
  | "DEPENDS_ON"  // e.g. Orders depends on Payment
  | "TRIGGERS"    // e.g. Signup triggers Notification
  | "SHARES_DATA"; // e.g. two features both touch the Users collection

export interface FeatureRelation {
  id: string; // `${sourceFeature}->${relation}->${targetFeature}`
  sourceFeature: string; // Feature id
  targetFeature: string; // Feature id
  relation: FeatureRelationType;
  confidence: number; // 0–1
  evidence: string[]; // entity-level relationship ids that support this inference
}