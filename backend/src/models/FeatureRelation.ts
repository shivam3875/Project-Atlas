import { Schema, model, Document, Types } from "mongoose";

export interface IFeatureRelation extends Document {
  projectId: Types.ObjectId;
  sourceFeature: string;
  targetFeature: string;
  relation: string;
  confidence: number;
  evidence: string[];
}

const FeatureRelationSchema = new Schema<IFeatureRelation>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  sourceFeature: { type: String, required: true },
  targetFeature: { type: String, required: true },
  relation: { type: String, required: true },
  confidence: { type: Number, required: true },
  evidence: { type: [String], default: [] },
});

FeatureRelationSchema.index({ projectId: 1, sourceFeature: 1 });
FeatureRelationSchema.index({ projectId: 1, targetFeature: 1 });

export default model<IFeatureRelation>("FeatureRelation", FeatureRelationSchema);