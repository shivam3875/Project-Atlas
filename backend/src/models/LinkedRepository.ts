import { Schema, model, Document, Types } from "mongoose";

export interface ILinkedRepository extends Document {
  projectId: Types.ObjectId;
  provider: "github" | "gitlab" | "bitbucket";
  repository: string; // e.g. "owner/repo"
  repoUrl: string;
  defaultBranch: string;
  webhookSecret: string;
  installationId?: string;
  connectedAt: Date;
}

const LinkedRepositorySchema = new Schema<ILinkedRepository>({
  projectId: {
    type: Schema.Types.ObjectId,
    ref: "Project",
    required: true,
    unique: true, // one project → one linked repo
  },
  provider: {
    type: String,
    enum: ["github", "gitlab", "bitbucket"],
    required: true,
  },
  repository: { type: String, required: true },
  repoUrl: { type: String, required: true },
  defaultBranch: { type: String, default: "main" },
  webhookSecret: { type: String, required: true },
  installationId: { type: String },
  connectedAt: { type: Date, default: Date.now },
});

LinkedRepositorySchema.index({ repoUrl: 1 });

export default model<ILinkedRepository>("LinkedRepository", LinkedRepositorySchema);