import { Types } from "mongoose";
import FileAnalysisModel from "../../models/FileAnalysis";
import type { FileAnalysis } from "../../types/analysis";

export const saveFileAnalysis = async (
  projectId: string | Types.ObjectId,
  analysis: FileAnalysis
) => {
  return FileAnalysisModel.findOneAndUpdate(
    { projectId, filePath: analysis.path },
    {
      projectId,
      filePath: analysis.path,
      imports: analysis.imports,
      exports: analysis.exports,
      functions: analysis.functions,
      classes: analysis.classes,
      reactComponents: analysis.reactComponents,
      routes: analysis.routes,
    },
    { upsert: true, returnDocument: "after" }
  );
};