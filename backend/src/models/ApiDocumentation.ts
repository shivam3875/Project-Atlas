import { Schema, model, Document, Types } from "mongoose";

export interface IApiDocumentation extends Document {
  projectId: Types.ObjectId;
  routeId: string;
  featureId?: string;
  method: string;
  path: string;
  controller: string | null;
  handlerName: string;
  middleware: string[];
  requestType: string;
  responseType: string;
  purpose: string;
  authenticationRequired: boolean;
  authenticationNotes: string;
  validationNotes: string;
  commonErrors: string[];
  businessRules: string[];
  markdown: string;
  generatedAt: Date;
}

const ApiDocumentationSchema = new Schema<IApiDocumentation>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  routeId: { type: String, required: true },
  featureId: { type: String },
  method: { type: String, required: true },
  path: { type: String, required: true },
  controller: { type: String, default: null },
  handlerName: { type: String, required: true },
  middleware: { type: [String], default: [] },
  requestType: { type: String, default: "" },
  responseType: { type: String, default: "" },
  purpose: { type: String, default: "" },
  authenticationRequired: { type: Boolean, default: false },
  authenticationNotes: { type: String, default: "" },
  validationNotes: { type: String, default: "" },
  commonErrors: { type: [String], default: [] },
  businessRules: { type: [String], default: [] },
  markdown: { type: String, default: "" },
  generatedAt: { type: Date, default: Date.now },
});

ApiDocumentationSchema.index({ projectId: 1, routeId: 1 }, { unique: true });

export default model<IApiDocumentation>("ApiDocumentation", ApiDocumentationSchema);