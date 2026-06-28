import { Schema, model, Document, Types } from "mongoose";
import type { DocumentationType } from "../types/documentation";

export interface IDocumentationDependency extends Document {
  projectId: Types.ObjectId;
  type: DocumentationType;
  referenceId: string;
  dependsOn: string[]; // referenceIds this doc was built from
}

const DocDependencySchema = new Schema<IDocumentationDependency>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  type: { type: String, required: true },
  referenceId: { type: String, required: true },
  dependsOn: { type: [String], default: [] },
});

DocDependencySchema.index(
  { projectId: 1, type: 1, referenceId: 1 },
  { unique: true }
);

export default model<IDocumentationDependency>(
  "DocumentationDependency",
  DocDependencySchema
);