import type { RepositoryEntity } from "../models/Repository";
import type { ClassEntity } from "../models/Class";
import type { FileEntity } from "../models/File";
import type { CollectionEntity } from "../models/Collection";

export class RepositoryExtractor {
  static extract(
    classes: ClassEntity[],
    files: FileEntity[],
    collections: CollectionEntity[]
  ): RepositoryEntity[] {
    const repoFiles = new Set(
      files.filter((f) => f.fileType === "repository").map((f) => f.path)
    );

    const entities: RepositoryEntity[] = [];

    for (const cls of classes) {
      if (!repoFiles.has(cls.filePath)) continue;

      // Naive collection matching: class name contains collection name
      // e.g. "UserRepository" → "User" collection
      const collectionsUsed = collections
        .filter((c) =>
          cls.name.toLowerCase().includes(c.name.toLowerCase())
        )
        .map((c) => c.name);

      entities.push({
        id: cls.id,
        name: cls.name,
        filePath: cls.filePath,
        className: cls.name,
        methods: cls.methods,
        collectionsUsed,
      });
    }

    return entities;
  }
}