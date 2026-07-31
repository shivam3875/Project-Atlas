import type { ServiceEntity } from "../models/Service";
import type { ClassEntity } from "../models/Class";
import type { FileEntity } from "../models/File";
import type { DependencyEdge } from "../../types/graph";

export class ServiceExtractor {
  static extract(
    classes: ClassEntity[],
    files: FileEntity[],
    edges: DependencyEdge[]
  ): ServiceEntity[] {
    const serviceFiles = new Set(
      files.filter((f) => f.fileType === "service").map((f) => f.path)
    );

    const entities: ServiceEntity[] = [];

    for (const cls of classes) {
      if (!serviceFiles.has(cls.filePath)) continue;

      const dependsOn = edges
        .filter((e) => e.source === cls.filePath)
        .map((e) => e.target);

      const usedBy = edges
        .filter((e) => e.target === cls.filePath)
        .map((e) => e.source);

      entities.push({
        id: cls.id,
        name: cls.name,
        filePath: cls.filePath,
        className: cls.name,
        methods: cls.methods,
        dependsOn,
        usedBy,
      });
    }

    return entities;
  }
}