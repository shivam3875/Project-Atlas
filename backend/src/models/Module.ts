import { Schema, model, Document, Types } from "mongoose";

export interface IModule extends Document {
  projectId: Types.ObjectId;
  name: string;
  displayName: string;
  files: string[];
}

const ModuleSchema = new Schema<IModule>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  name: { type: String, required: true },
  displayName: { type: String, required: true },
  files: { type: [String], default: [] },
});

ModuleSchema.index({ projectId: 1, name: 1 }, { unique: true });

export default model<IModule>("Module", ModuleSchema);