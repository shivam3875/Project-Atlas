import { Schema, model, Document, Types } from "mongoose";
import type { EntityType } from "../Knowledge/models/KnowledgeEntity";

export interface IKnowledgeEntity extends Document {
  projectId: Types.ObjectId;
  entityType: EntityType;
  entityId: string;
  data: Record<string, any>;
}

const KnowledgeEntitySchema = new Schema<IKnowledgeEntity>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  entityType: {
    type: String,
    enum: [
      "file", "class", "function", "route", "component",
      "service", "repository", "middleware", "collection", "externalApi",
    ],
    required: true,
  },
  entityId: { type: String, required: true },
  data: { type: Schema.Types.Mixed, required: true },
});

KnowledgeEntitySchema.index(
  { projectId: 1, entityType: 1, entityId: 1 },
  { unique: true }
);
KnowledgeEntitySchema.index({ projectId: 1, entityType: 1 }); // fast type-filtered queries

export default model<IKnowledgeEntity>("KnowledgeEntity", KnowledgeEntitySchema);