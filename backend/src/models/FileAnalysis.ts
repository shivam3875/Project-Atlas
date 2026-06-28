import { Schema, model, Document, Types } from "mongoose";
import type {
  ImportInfo,
  ExportInfo,
  FunctionInfo,
  ClassInfo,
  ReactComponentInfo,
  RouteInfo,
} from "../types/analysis";

export interface IFileAnalysis extends Document {
  projectId: Types.ObjectId;
  filePath: string;
  imports: ImportInfo[];
  exports: ExportInfo[];
  functions: FunctionInfo[];
  classes: ClassInfo[];
  reactComponents: ReactComponentInfo[];
  routes: RouteInfo[];
}

const FileAnalysisSchema = new Schema<IFileAnalysis>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  filePath: { type: String, required: true },
  imports: { type: Schema.Types.Mixed, default: [] },
  exports: { type: Schema.Types.Mixed, default: [] },
  functions: { type: Schema.Types.Mixed, default: [] },
  classes: { type: Schema.Types.Mixed, default: [] },
  reactComponents: { type: Schema.Types.Mixed, default: [] },
  routes: { type: Schema.Types.Mixed, default: [] },
});

export default model<IFileAnalysis>("FileAnalysis", FileAnalysisSchema);