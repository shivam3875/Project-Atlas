import type { CollectionEntity } from "../models/Collection";
import type { IFileAnalysis } from "../../models/FileAnalysis";

export class CollectionExtractor {
  static extract(analyses: IFileAnalysis[]): CollectionEntity[] {
    const entities: CollectionEntity[] = [];

    for (const analysis of analyses) {
      // Heuristic: files with "model" in path + a class/export matching
      // PascalCase singular noun are likely Mongoose models
      const isModelFile = analysis.filePath.toLowerCase().includes("model");
      if (!isModelFile) continue;

      for (const exp of analysis.exports) {
        if (exp.type === "default" || exp.type === "named") {
          entities.push({
            id: exp.name,
            name: exp.name,
            filePath: analysis.filePath,
            fields: [], // requires deeper schema parsing — placeholder for now
            usedByFiles: [], // populated via cross-reference in the engine
          });
        }
      }
    }

    return entities;
  }
}