import { Schema, model, Document, Types } from "mongoose";
import type { RelationshipType } from "../Knowledge/models/Relationship";
export interface IKnowledgeRelationship extends Document {
  projectId: Types.ObjectId;
  sourceId: string;
  targetId: string;
  relationshipType: RelationshipType;
}

const KnowledgeRelationshipSchema = new Schema<IKnowledgeRelationship>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  sourceId: { type: String, required: true },
  targetId: { type: String, required: true },
  relationshipType: { type: String, required: true },
});

KnowledgeRelationshipSchema.index({ projectId: 1, sourceId: 1 });
KnowledgeRelationshipSchema.index({ projectId: 1, targetId: 1 });
KnowledgeRelationshipSchema.index({ projectId: 1, relationshipType: 1 });

export default model<IKnowledgeRelationship>(
  "KnowledgeRelationship",
  KnowledgeRelationshipSchema
);