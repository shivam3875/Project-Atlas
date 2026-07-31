import { Schema, model, Document, Types } from "mongoose";

export interface IPRSummary extends Document {
  projectId: Types.ObjectId;
  prNumber: number;
  title: string;
  author: string;
  sourceBranch: string;
  targetBranch: string;
  changedFeatures: { featureId: string; featureName: string }[];
  changedRoutes: { method: string; path: string }[];
  changedCollections: string[];
  affectedFeatures: { featureId: string; featureName: string }[];
  riskLevel: string;
  markdown: string;
  generatedAt: Date;
}

const PRSummarySchema = new Schema<IPRSummary>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  prNumber: { type: Number, required: true },
  title: { type: String, default: "" },
  author: { type: String, default: "" },
  sourceBranch: { type: String, default: "" },
  targetBranch: { type: String, default: "" },
  changedFeatures: { type: Schema.Types.Mixed, default: [] },
  changedRoutes: { type: Schema.Types.Mixed, default: [] },
  changedCollections: { type: [String], default: [] },
  affectedFeatures: { type: Schema.Types.Mixed, default: [] },
  riskLevel: { type: String, default: "low" },
  markdown: { type: String, default: "" },
  generatedAt: { type: Date, default: Date.now },
});

PRSummarySchema.index({ projectId: 1, prNumber: 1 }, { unique: true });

export default model<IPRSummary>("PRSummary", PRSummarySchema);