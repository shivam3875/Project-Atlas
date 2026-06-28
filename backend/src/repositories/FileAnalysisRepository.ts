import { Types } from "mongoose";
import FileAnalysisModel, { IFileAnalysis } from "../models/FileAnalysis";
import type { FileAnalysis } from "../types/analysis";

export class FileAnalysisRepository {
  static async saveAnalysis(
    projectId: string | Types.ObjectId,
    analysis: FileAnalysis
  ): Promise<IFileAnalysis | null> {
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
      { upsert: true, new: true }
    );
  }

  static async bulkInsert(
    projectId: string | Types.ObjectId,
    analyses: FileAnalysis[]
  ): Promise<void> {
    if (analyses.length === 0) return;

    const docs = analyses.map((analysis) => ({
      projectId,
      filePath: analysis.path,
      imports: analysis.imports,
      exports: analysis.exports,
      functions: analysis.functions,
      classes: analysis.classes,
      reactComponents: analysis.reactComponents,
      routes: analysis.routes,
    }));

    await FileAnalysisModel.insertMany(docs);
  }

  static async findByProject(projectId: string | Types.ObjectId): Promise<IFileAnalysis[]> {
    return FileAnalysisModel.find({ projectId });
  }

  static async findByFile(
    projectId: string | Types.ObjectId,
    filePath: string
  ): Promise<IFileAnalysis | null> {
    return FileAnalysisModel.findOne({ projectId, filePath });
  }

  static async deleteProjectAnalysis(projectId: string | Types.ObjectId): Promise<void> {
    await FileAnalysisModel.deleteMany({ projectId });
  }
}