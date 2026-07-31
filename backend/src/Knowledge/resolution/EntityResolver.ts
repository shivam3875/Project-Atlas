// Raw entities (from all 10 extractors)
//         ↓
// 1. Group by normalized identity key (file + name, case-insensitive, stripped of suffixes)
//         ↓
// 2. Merge groups into one canonical entity per key
//         ↓
// 3. Assign stable canonical ID
//         ↓
// 4. Build alias map (old IDs → canonical ID) for relationship rewriting
//         ↓
// Resolved entities + alias map

// The resolver doesn't mutate entity shape (a ServiceEntity stays a ServiceEntity) — its 
// job is purely deduplication and ID stabilization across entity arrays that may reference 
// the "same" real-world thing under slightly different names (UserService, userservice, UserService.ts).



interface ResolvableEntity {
  id: string;
  name: string;
  filePath?: string;
}

interface ResolutionResult<T extends ResolvableEntity> {
  resolved: T[];
  aliasMap: Map<string, string>; // original id -> canonical id
}

export class EntityResolver {
  // Normalizes a name for comparison: lowercase, strip common suffixes
  private static normalizeName(name: string): string {
    return name
      .toLowerCase()
      .replace(/\.(ts|tsx|js|jsx)$/, "")
      .replace(/(service|controller|repository|component)$/, (match) => match) // keep suffix, just normalize case
      .trim();
  }

  // Builds a grouping key: same file + same normalized name = same entity
  private static identityKey(entity: ResolvableEntity): string {
    const normalizedName = this.normalizeName(entity.name);
    const file = entity.filePath ?? "";
    return `${file}::${normalizedName}`;
  }

  static resolve<T extends ResolvableEntity>(
    entities: T[]
  ): ResolutionResult<T> {
    const groups = new Map<string, T[]>();

    // Step 1: group by identity key
    for (const entity of entities) {
      const key = this.identityKey(entity);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(entity);
    }

    const resolved: T[] = [];
    const aliasMap = new Map<string, string>();

    // Step 2 + 3: merge each group into one canonical entity
    for (const [key, group] of groups.entries()) {
      const canonical = this.merge(group);
      resolved.push(canonical);

      // Step 4: every original id in this group now points to canonical.id
      for (const entity of group) {
        aliasMap.set(entity.id, canonical.id);
      }
    }

    return { resolved, aliasMap };
  }

  // Merges a group of duplicate entities into one — prefers the entity
  // with the most complete data (longest arrays, non-empty fields)
  private static merge<T extends ResolvableEntity>(group: T[]): T {
    if (group.length === 1) return group[0];

    // Pick the "richest" entity as the base — the one with the most keys populated
    const base = group.reduce((richest, current) => {
      const richestScore = this.completenessScore(richest);
      const currentScore = this.completenessScore(current);
      return currentScore > richestScore ? current : richest;
    });

    return base;
  }

//   private static completenessScore(entity: ResolvableEntity): number {
//     return Object.values(entity as any).reduce((score, value) => {
//       if (Array.isArray(value)) return score + value.length;
//       if (typeof value === "string" && value.length > 0) return score + 1;
//       return score;
//     }, 0);
//   }


private static completenessScore(entity: ResolvableEntity): number {
  return Object.values(entity as any).reduce<number>((score, value) => {
    if (Array.isArray(value)) return score + value.length;
    if (typeof value === "string" && value.length > 0) return score + 1;
    return score;
  }, 0);
}


  // Given an old entity id, returns the canonical id (or the id itself if unresolved)
  static resolveId(
    id: string,
    aliasMap: Map<string, string>
  ): string {
    return aliasMap.get(id) ?? id;
  }
}