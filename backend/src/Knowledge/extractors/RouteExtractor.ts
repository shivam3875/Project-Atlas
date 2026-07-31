import type { RouteEntity } from "../models/Route";
import type { IFileAnalysis } from "../../models/FileAnalysis";

export class RouteExtractor {
  static extract(analyses: IFileAnalysis[]): RouteEntity[] {
    const entities: RouteEntity[] = [];

    for (const analysis of analyses) {
      for (const route of analysis.routes) {
        entities.push({
          id: `${route.method}:${route.path}`,
          method: route.method,
          path: route.path,
          handlerName: route.handlerName,
          middlewareNames: route.middlewareNames,
          filePath: analysis.filePath,
        });
      }
    }

    return entities;
  }
}