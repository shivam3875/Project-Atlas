import { Schema, model, Document, Types } from "mongoose";

export interface IGeneratedDoc extends Document {
  projectId: Types.ObjectId;
  markdown: string;
}

const GeneratedDocSchema = new Schema<IGeneratedDoc>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  markdown: { type: String, required: true },
});

export default model<IGeneratedDoc>("GeneratedDoc", GeneratedDocSchema);