import { Schema, model, Document, Types } from "mongoose";

export interface IFeatureEntity extends Document {
  projectId: Types.ObjectId;
  featureId: string;
  entityId: string;
  entityType: string;
  reason: string;
  weight: number;
}

const FeatureEntitySchema = new Schema<IFeatureEntity>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  featureId: { type: String, required: true },
  entityId: { type: String, required: true },
  entityType: { type: String, required: true },
  reason: { type: String, required: true },
  weight: { type: Number, required: true },
});

FeatureEntitySchema.index({ projectId: 1, featureId: 1 });
FeatureEntitySchema.index({ projectId: 1, entityId: 1 });

export default model<IFeatureEntity>("FeatureEntity", FeatureEntitySchema);