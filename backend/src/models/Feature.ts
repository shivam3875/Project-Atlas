import { Schema, model, Document, Types } from "mongoose";

export interface IFeature extends Document {
  projectId: Types.ObjectId;
  featureId: string;
  name: string;
  confidence: number;
  routes: string[];
  controllers: string[];
  services: string[];
  repositories: string[];
  components: string[];
  middleware: string[];
  collections: string[];
  externalApis: string[];
}

const FeatureSchema = new Schema<IFeature>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  featureId: { type: String, required: true },
  name: { type: String, required: true },
  confidence: { type: Number, required: true },
  routes: { type: [String], default: [] },
  controllers: { type: [String], default: [] },
  services: { type: [String], default: [] },
  repositories: { type: [String], default: [] },
  components: { type: [String], default: [] },
  middleware: { type: [String], default: [] },
  collections: { type: [String], default: [] },
  externalApis: { type: [String], default: [] },
});

FeatureSchema.index({ projectId: 1, featureId: 1 }, { unique: true });

export default model<IFeature>("Feature", FeatureSchema);