import { Schema, model, Document, Types } from "mongoose";

export interface IFunction extends Document {
  projectId: Types.ObjectId;
  fileId: Types.ObjectId;
  name: string;
  parameters: string[];
  description: string;
}

const FunctionSchema = new Schema<IFunction>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  fileId: { type: Schema.Types.ObjectId, ref: "File", required: true },
  name: { type: String, required: true },
  parameters: { type: [String], default: [] },
  description: { type: String, default: "" },
});

export default model<IFunction>("Function", FunctionSchema);