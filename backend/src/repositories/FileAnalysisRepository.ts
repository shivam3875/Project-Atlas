import { Types } from "mongoose";
import FileAnalysisModel, { IFileAnalysis } from "../models/FileAnalysis";
import type { FileAnalysis } from "../types/analysis";

export class FileAnalysisRepository {
  // static async saveAnalysis(
  //   projectId: string | Types.ObjectId,
  //   analysis: FileAnalysis
  // ): Promise<IFileAnalysis | null> {
  //   return FileAnalysisModel.findOneAndUpdate(
  //     { projectId, filePath: analysis.path },
  //     {
  //       projectId,
  //       filePath: analysis.path,
  //       imports: analysis.imports,
  //       exports: analysis.exports,
  //       functions: analysis.functions,
  //       classes: analysis.classes,
  //       reactComponents: analysis.reactComponents,
  //       routes: analysis.routes,
  //     },
  //     { upsert: true, new: true }
  //   );
  // }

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


    static async deleteByFilePath(
    projectId: string | Types.ObjectId,
    filePath: string
  ): Promise<void> {
    await FileAnalysisModel.deleteOne({ projectId, filePath });
  }

  static async saveAnalysis(
    projectId: string | Types.ObjectId,
    analysis: FileAnalysis
  ): Promise<void> {
    await FileAnalysisModel.findOneAndUpdate(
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
        analyzedAt: new Date(),
      },
      { upsert: true }
    );
  }  

}






// The mismatch is simple: IFileAnalysis (Mongoose model) uses filePath, but FileAnalysis (the type that buildDependencyGraph expects) uses path. Fix it with a quick map before the call:

// ts
// // src/git/services/GitRepositoryService.ts
// // Replace this line:
// const edges = buildDependencyGraph(allAnalyses);

// // With this:
// const edges = buildDependencyGraph(
//   allAnalyses.map((f) => ({
//     path: f.filePath,
//     imports: f.imports,
//     exports: f.exports,
//     functions: f.functions,
//     classes: f.classes,
//     reactComponents: f.reactComponents,
//     routes: f.routes,
//   }))
// );
// Same fix is needed in runProjectAnalysis.ts if it ever calls buildDependencyGraph with raw IFileAnalysis[] results from findByProject. The root cause is that FileAnalysisRepository.findByProject() returns Mongoose documents with filePath, but the graph builder was designed around the in-memory FileAnalysis type that uses path. The cleanest long-term fix would be adding a static mapper to FileAnalysisRepository:

// ts
// // src/repositories/FileAnalysisRepository.ts
// static toFileAnalysis(doc: IFileAnalysis): FileAnalysis {
//   return {
//     path: doc.filePath,
//     imports: doc.imports,
//     exports: doc.exports,
//     functions: doc.functions,
//     classes: doc.classes,
//     reactComponents: doc.reactComponents,
//     routes: doc.routes,
//   };
// }

// static async findByProjectMapped(projectId: string | Types.ObjectId): Promise<FileAnalysis[]> {
//   const docs = await FileAnalysisModel.find({ projectId });
//   return docs.map(this.toFileAnalysis);
// }
// Then in GitRepositoryService.ts:

// ts
// const allAnalyses = await FileAnalysisRepository.findByProjectMapped(projectId);
// const edges = buildDependencyGraph(allAnalyses);
// This is cleaner than inline mapping at every call site — anywhere you need to pass stored analyses to a function expecting FileAnalysis[], you use findByProjectMapped() instead of findByProject().

