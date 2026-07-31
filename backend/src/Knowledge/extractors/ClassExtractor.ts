import type { ClassEntity } from "../models/Class";
import type { IFileAnalysis } from "../../models/FileAnalysis";

export class ClassExtractor {
  static extract(analyses: IFileAnalysis[]): ClassEntity[] {
    const entities: ClassEntity[] = [];

    for (const analysis of analyses) {
      for (const cls of analysis.classes) {
        entities.push({
          id: `${analysis.filePath}::${cls.name}`,
          name: cls.name,
          filePath: analysis.filePath,
          methods: cls.methods,
          properties: cls.properties,
          isExported: cls.isExported,
          extends: cls.extends,
        });
      }
    }

    return entities;
  }
}