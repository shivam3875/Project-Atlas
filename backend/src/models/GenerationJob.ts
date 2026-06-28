import { Schema, model, Document, Types } from "mongoose";
import type { JobStatus, GenerationProgress } from "../types/generationJob";

export interface IGenerationJobDoc extends Document {
  projectId: Types.ObjectId;
  status: JobStatus;
  progress: GenerationProgress;
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
}

const GenerationJobSchema = new Schema<IGenerationJobDoc>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  status: {
    type: String,
    enum: ["PENDING", "RUNNING", "COMPLETED", "FAILED"],
    default: "PENDING",
  },
  progress: {
    functions: {
      completed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
    files: {
      completed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
    subsystems: {
      completed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
    modules: {
        completed: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
        failed: { type: Number, default: 0 },
    },
    repository: {
      completed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
  },
  error: { type: String },
  startedAt: { type: Date },
  completedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

export default model<IGenerationJobDoc>("GenerationJob", GenerationJobSchema);