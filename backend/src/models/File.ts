import { Schema, model, Document, Types } from "mongoose";

export interface IFile extends Document {
  projectId: Types.ObjectId;
  path: string;
  extension: string;
  size: number;
}

const FileSchema = new Schema<IFile>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  path: { type: String, required: true },
  extension: { type: String, default: "" },
  size: { type: Number, required: true },
});

export default model<IFile>("File", FileSchema);