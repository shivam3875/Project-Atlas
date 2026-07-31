import { Schema, model, Document } from "mongoose";

export interface IProject extends Document {
  name: string;
  repoUrl: string;
  localPath?: string;
  status: "pending" | "cloning" | "scanning" | "ready" | "analyzing" | "completed" | "failed";
  createdAt: Date;
  lastCommitHash: string;
}

const ProjectSchema = new Schema<IProject>({
  name: { type: String, required: true },
  localPath: { type: String },
  repoUrl: { type: String, required: true },
  status: {
    type: String,
    enum: ["pending", "cloning", "scanning", "ready", "analyzing", "completed", "failed"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
  lastCommitHash: { type: String },
});

export default model<IProject>("Project", ProjectSchema);