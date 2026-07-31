import type { MiddlewareEntity } from "../models/Middleware";
import type { FunctionEntity } from "../models/Function";
import type { FileEntity } from "../models/File";
import type { RouteEntity } from "../models/Route";

export class MiddlewareExtractor {
  static extract(
    functions: FunctionEntity[],
    files: FileEntity[],
    routes: RouteEntity[]
  ): MiddlewareEntity[] {
    const middlewareFiles = new Set(
      files.filter((f) => f.fileType === "middleware").map((f) => f.path)
    );

    const entities: MiddlewareEntity[] = [];

    for (const fn of functions) {
      if (!middlewareFiles.has(fn.filePath)) continue;

      // Routes that reference this middleware by handler name
      // (best-effort — middleware usage in route chains isn't fully tracked yet)
      const usedByRoutes = routes
        .filter((r) => r.middlewareNames.includes(fn.name))
        .map((r) => r.id);

      entities.push({
        id: fn.id,
        name: fn.name,
        filePath: fn.filePath,
        usedByRoutes,
      });
    }

    return entities;
  }
}