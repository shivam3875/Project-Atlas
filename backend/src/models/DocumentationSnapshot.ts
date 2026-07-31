import { Schema, model, Document, Types } from "mongoose";

export interface IDocumentationSnapshot extends Document {
  projectId: Types.ObjectId;
  commitHash: string;
  branch: string;
  generatedAt: Date;
  documentationVersion: number; // auto-incrementing per project
  knowledgeGraphVersion: number;

  // Snapshot of key counts — used for fast diff without loading full docs
  featureCount: number;
  routeCount: number;
  collectionCount: number;
  serviceCount: number;

  // Entity ID sets — used for algorithmic comparison
  featureIds: string[];
  routeIds: string[];
  collectionIds: string[];
  serviceIds: string[];
}

const DocumentationSnapshotSchema = new Schema<IDocumentationSnapshot>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  commitHash: { type: String, required: true },
  branch: { type: String, required: true },
  generatedAt: { type: Date, default: Date.now },
  documentationVersion: { type: Number, required: true },
  knowledgeGraphVersion: { type: Number, required: true },
  featureCount: { type: Number, default: 0 },
  routeCount: { type: Number, default: 0 },
  collectionCount: { type: Number, default: 0 },
  serviceCount: { type: Number, default: 0 },
  featureIds: { type: [String], default: [] },
  routeIds: { type: [String], default: [] },
  collectionIds: { type: [String], default: [] },
  serviceIds: { type: [String], default: [] },
});

// One snapshot per project per commit — same commit re-processed = overwrite
DocumentationSnapshotSchema.index(
  { projectId: 1, commitHash: 1 },
  { unique: true }
);
// Fast lookup for "latest snapshot" and version ordering
DocumentationSnapshotSchema.index(
  { projectId: 1, documentationVersion: -1 }
);

export default model<IDocumentationSnapshot>(
  "DocumentationSnapshot",
  DocumentationSnapshotSchema
);