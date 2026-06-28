import { Schema, model, Document, Types } from "mongoose";
import type { DocumentationType } from "../types/documentation";

export type DocumentationStatus = "PENDING" | "GENERATING" | "COMPLETED" | "FAILED";

export interface IDocumentationDoc extends Document {
  projectId: Types.ObjectId;
  type: DocumentationType;
  referenceId: string;
  markdown: string;
  status: DocumentationStatus;
  generatedAt: Date;
}

const DocumentationSchema = new Schema<IDocumentationDoc>({
  projectId: {
    type: Schema.Types.ObjectId,
    ref: "Project",
    required: true,
  },
  type: {
    type: String,
    enum: ["repository", "module", "file", "function"],
    required: true,
  },
  referenceId: {
    type: String,
    required: true,
  },
  markdown: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["PENDING", "GENERATING", "COMPLETED", "FAILED"], // <<===
    default: "PENDING",
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index — fast lookup by project + type + referenceId
// Also enforces one doc per (project, type, reference) combination
DocumentationSchema.index(
  { projectId: 1, type: 1, referenceId: 1 },
  { unique: true }
);

export default model<IDocumentationDoc>("Documentation", DocumentationSchema);