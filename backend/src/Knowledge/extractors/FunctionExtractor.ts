import type { FunctionEntity } from "../models/Function";
import type { IFileAnalysis } from "../../models/FileAnalysis";

export class FunctionExtractor {
  static extract(analyses: IFileAnalysis[]): FunctionEntity[] {
    const entities: FunctionEntity[] = [];

    for (const analysis of analyses) {
      // Standalone functions
      for (const fn of analysis.functions) {
        entities.push({
          id: `${analysis.filePath}::${fn.name}`,
          name: fn.name,
          filePath: analysis.filePath,
          parameters: fn.parameters,
          returnType: fn.returnType,
          isAsync: fn.isAsync,
          isExported: fn.isExported,
        });
      }

      // Class methods (cross-referenced by className)
      for (const cls of analysis.classes) {
        for (const methodName of cls.methods) {
          // Avoid duplicate if already captured as standalone function
          const alreadyExists = entities.some(
            (e) => e.id === `${analysis.filePath}::${methodName}`
          );
          if (alreadyExists) continue;

          entities.push({
            id: `${analysis.filePath}::${methodName}`,
            name: methodName,
            filePath: analysis.filePath,
            className: cls.name,
            parameters: [],
            returnType: "unknown",
            isAsync: false,
            isExported: false,
          });
        }
      }
    }

    return entities;
  }
}