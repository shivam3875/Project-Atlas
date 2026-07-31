import { Schema, model, Document, Types } from "mongoose";

export interface IArchitectureChange extends Document {
  projectId: Types.ObjectId;
  fromVersion: number;
  toVersion: number;
  fromCommit: string;
  toCommit: string;
  generatedAt: Date;
  features: any[];
  routes: any[];
  services: any[];
  repositories: any[];
  collections: any[];
  externalApis: any[];
  dependencies: any[];
  summary: {
    totalChanges: number;
    breakingChanges: number;
    isBreaking: boolean;
    addedCount: number;
    removedCount: number;
    modifiedCount: number;
  };
  aiSummary?: string;
}

const ArchitectureChangeSchema = new Schema<IArchitectureChange>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  fromVersion: { type: Number, required: true },
  toVersion: { type: Number, required: true },
  fromCommit: { type: String, required: true },
  toCommit: { type: String, required: true },
  generatedAt: { type: Date, default: Date.now },
  features: { type: Schema.Types.Mixed, default: [] },
  routes: { type: Schema.Types.Mixed, default: [] },
  services: { type: Schema.Types.Mixed, default: [] },
  repositories: { type: Schema.Types.Mixed, default: [] },
  collections: { type: Schema.Types.Mixed, default: [] },
  externalApis: { type: Schema.Types.Mixed, default: [] },
  dependencies: { type: Schema.Types.Mixed, default: [] },
  summary: {
    totalChanges: { type: Number, default: 0 },
    breakingChanges: { type: Number, default: 0 },
    isBreaking: { type: Boolean, default: false },
    addedCount: { type: Number, default: 0 },
    removedCount: { type: Number, default: 0 },
    modifiedCount: { type: Number, default: 0 },
  },
  aiSummary: { type: String },
});

ArchitectureChangeSchema.index(
  { projectId: 1, fromVersion: 1, toVersion: 1 },
  { unique: true }
);

export default model<IArchitectureChange>(
  "ArchitectureChange",
  ArchitectureChangeSchema
);