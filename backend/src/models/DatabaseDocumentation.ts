import { Schema, model, Document, Types } from "mongoose";

export interface IDatabaseDocumentation extends Document {
  projectId: Types.ObjectId;
  collectionId: string;
  featureId: string | null;
  collectionName: string;
  fields: { name: string; type: string }[];
  referencedByRepositories: string[];
  referencedByServices: string[];
  purpose: string;
  businessRole: string;
  commonOperations: string[];
  bestPractices: string[];
  markdown: string;
  generatedAt: Date;
}

const DatabaseDocumentationSchema = new Schema<IDatabaseDocumentation>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  collectionId: { type: String, required: true },
  featureId: { type: String, default: null },
  collectionName: { type: String, required: true },
  fields: { type: Schema.Types.Mixed, default: [] },
  referencedByRepositories: { type: [String], default: [] },
  referencedByServices: { type: [String], default: [] },
  purpose: { type: String, default: "" },
  businessRole: { type: String, default: "" },
  commonOperations: { type: [String], default: [] },
  bestPractices: { type: [String], default: [] },
  markdown: { type: String, default: "" },
  generatedAt: { type: Date, default: Date.now },
});

DatabaseDocumentationSchema.index(
  { projectId: 1, collectionId: 1 },
  { unique: true }
);

export default model<IDatabaseDocumentation>(
  "DatabaseDocumentation",
  DatabaseDocumentationSchema
);