// import type { GitChangedFile } from "../models/GitModels";

// const ANALYZABLE_EXTENSIONS = new Set(["ts", "tsx", "js", "jsx"]);
// const IGNORE_PATTERNS = [
//   "node_modules/", ".git/", "dist/", "build/", ".next/",
//   "__tests__/", ".test.", ".spec.",
// ];

// export class GitChangeDetector {
//   static filterAnalyzable(files: GitChangedFile[]): GitChangedFile[] {
//     return files.filter((f) => {
//       // Remove deleted files — nothing to re-analyze
//       if (f.status === "removed") return false;

//       // Must be an analyzable extension
//       const ext = f.path.split(".").pop() ?? "";
//       if (!ANALYZABLE_EXTENSIONS.has(ext)) return false;

//       // Must not match any ignore pattern
//       const isIgnored = IGNORE_PATTERNS.some((pattern) =>
//         f.path.includes(pattern)
//       );
//       return !isIgnored;
//     });
//   }

//   // Groups changes by impact scope — helps the incremental pipeline
//   // prioritize which layers need regenerating
//   static classifyChanges(files: GitChangedFile[]): {
//     sourceFiles: string[];
//     configFiles: string[];
//     testFiles: string[];
//   } {
//     const sourceFiles: string[] = [];
//     const configFiles: string[] = [];
//     const testFiles: string[] = [];

//     for (const file of files) {
//       if (file.path.includes(".test.") || file.path.includes(".spec.")) {
//         testFiles.push(file.path);
//       } else if (
//         file.path.includes("config") ||
//         file.path.endsWith(".json") ||
//         file.path.endsWith(".env")
//       ) {
//         configFiles.push(file.path);
//       } else {
//         sourceFiles.push(file.path);
//       }
//     }

//     return { sourceFiles, configFiles, testFiles };
//   }
// }





// export interface ChangedFiles {
//   added: string[];
//   modified: string[];
//   removed: string[];
// }

// const IGNORE_EXTENSIONS = new Set([
//   "md", "mdx", "txt", "rst",       // documentation
//   "json", "yaml", "yml", "toml",    // config — re-add if config analysis needed later
//   "png", "jpg", "jpeg", "gif", "svg", "ico", "webp", // images
//   "css", "scss", "less",            // styles
//   "lock", "sum",                    // lock files
// ]);

// const IGNORE_PATHS = [
//   "node_modules/", ".git/", "dist/", "build/", ".next/", "coverage/",
// ];

// const shouldIgnore = (filePath: string): boolean => {
//   if (IGNORE_PATHS.some((p) => filePath.includes(p))) return true;
//   const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
//   return IGNORE_EXTENSIONS.has(ext);
// };

// export class GitChangeDetectorService {
//   // Extracts changed files directly from the raw GitHub push webhook payload
//   static extract(payload: Record<string, any>): ChangedFiles {
//     const added = new Set<string>();
//     const modified = new Set<string>();
//     const removed = new Set<string>();

//     const commits: any[] = payload.commits ?? [];

//     for (const commit of commits) {
//       for (const path of commit.added ?? []) {
//         if (!shouldIgnore(path)) added.add(path);
//       }
//       for (const path of commit.modified ?? []) {
//         if (!shouldIgnore(path)) modified.add(path);
//       }
//       for (const path of commit.removed ?? []) {
//         removed.add(path); // always track removals — needed to clean up stale knowledge
//       }
//     }

//     // If a file appears in both added and modified across commits, prefer added
//     for (const path of added) modified.delete(path);

//     return {
//       added: Array.from(added),
//       modified: Array.from(modified),
//       removed: Array.from(removed),
//     };
//   }
// }





export interface ChangedFiles {
  added: string[];
  modified: string[];
  removed: string[];
}

const IGNORE_EXTENSIONS = new Set([
  "md", "mdx", "txt", "rst",
  "json", "yaml", "yml", "toml",
  "png", "jpg", "jpeg", "gif", "svg", "ico", "webp",
  "css", "scss", "less",
  "lock", "sum",
]);

const IGNORE_PATHS = [
  "node_modules/",
  ".git/",
  "dist/",
  "build/",
  ".next/",
  "coverage/",
];

const shouldIgnore = (filePath: string): boolean => {
  if (IGNORE_PATHS.some((p) => filePath.includes(p))) return true;
  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  return IGNORE_EXTENSIONS.has(ext);
};

export class GitChangeDetectorService {
  static extract(payload: Record<string, any>): ChangedFiles {
    const added = new Set<string>();
    const modified = new Set<string>();
    const removed = new Set<string>();

    const commits: any[] = payload.commits ?? [];

    for (const commit of commits) {
      for (const path of commit.added ?? []) {
        if (!shouldIgnore(path)) added.add(path);
      }
      for (const path of commit.modified ?? []) {
        if (!shouldIgnore(path)) modified.add(path);
      }
      for (const path of commit.removed ?? []) {
        // always track removals to clean up stale knowledge
        removed.add(path);
      }
    }

    // if a file appears in both added and modified across commits, prefer added
    for (const path of added) modified.delete(path);

    return {
      added: Array.from(added),
      modified: Array.from(modified),
      removed: Array.from(removed),
    };
  }
}