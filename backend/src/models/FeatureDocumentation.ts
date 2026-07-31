import { Schema, model, Document, Types } from "mongoose";

export interface IFeatureDocumentation extends Document {
  projectId: Types.ObjectId;
  featureId: string;
  title: string;
  summary: string;
  overview: string;
  responsibilities: string[];
  entryPoints: { type: string; label: string; entityId: string }[];
  routes: string[];
  database: { collectionName: string; entityId: string; usedBy: string[] }[];
  dependencies: { featureId: string; featureName: string; relation: string }[];
  internalFlow: { title: string; content: string }[];
  extensionGuide: string;
  sections: { title: string; content: string }[];
  markdown: string;
  generatedAt: Date;
}

const FeatureDocumentationSchema = new Schema<IFeatureDocumentation>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  featureId: { type: String, required: true },
  title: { type: String, required: true },
  summary: { type: String, default: "" },
  overview: { type: String, default: "" },
  responsibilities: { type: [String], default: [] },
  entryPoints: { type: Schema.Types.Mixed, default: [] },
  routes: { type: [String], default: [] },
  database: { type: Schema.Types.Mixed, default: [] },
  dependencies: { type: Schema.Types.Mixed, default: [] },
  internalFlow: { type: Schema.Types.Mixed, default: [] },
  extensionGuide: { type: String, default: "" },
  sections: { type: Schema.Types.Mixed, default: [] },
  markdown: { type: String, default: "" },
  generatedAt: { type: Date, default: Date.now },
});

FeatureDocumentationSchema.index(
  { projectId: 1, featureId: 1 },
  { unique: true }
);

export default model<IFeatureDocumentation>(
  "FeatureDocumentation",
  FeatureDocumentationSchema
);