import { Schema, model, Document, Types } from "mongoose";

export interface IDependencyEdge extends Document {
  projectId: Types.ObjectId;
  source: string;
  target: string;
}

const DependencyEdgeSchema = new Schema<IDependencyEdge>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  source: { type: String, required: true },
  target: { type: String, required: true },
});

export default model<IDependencyEdge>("DependencyEdge", DependencyEdgeSchema);