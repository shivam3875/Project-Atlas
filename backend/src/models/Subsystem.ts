import { Schema, model, Document, Types } from "mongoose";

export interface ISubsystem extends Document {
  projectId: Types.ObjectId;
  name: string;
  displayName: string;
  parentFolder: string;
  files: string[];
}

const SubsystemSchema = new Schema<ISubsystem>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  name: { type: String, required: true },
  displayName: { type: String, required: true },
  parentFolder: { type: String, required: true },
  files: { type: [String], default: [] },
});

SubsystemSchema.index({ projectId: 1, name: 1 }, { unique: true });

export default model<ISubsystem>("Subsystem", SubsystemSchema);