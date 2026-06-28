import path from "path";
import type { FileAnalysis } from "../../types/analysis";
import type { DependencyEdge } from "../../types/graph";

const RESOLVABLE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx"];

const normalize = (filePath: string): string => filePath.split(path.sep).join("/");

const resolveImportTarget = (
  sourceFilePath: string,
  importModule: string,
  knownFiles: Set<string>
): string | null => {
  if (!importModule.startsWith(".")) {
    return null; // external package — not part of the internal graph
  }

  const sourceDir = path.dirname(sourceFilePath);
  const resolvedBase = normalize(path.join(sourceDir, importModule));

  // Try the path as-is, with each extension, and as a folder's index file
  const candidates = [
    resolvedBase,
    ...RESOLVABLE_EXTENSIONS.map((ext) => `${resolvedBase}${ext}`),
    ...RESOLVABLE_EXTENSIONS.map((ext) => `${resolvedBase}/index${ext}`),
  ];

  for (const candidate of candidates) {
    if (knownFiles.has(candidate)) {
      return candidate;
    }
  }

  return null; // points to a file that wasn't analyzed (e.g. a .json or asset)
};

export const buildDependencyGraph = (analyses: FileAnalysis[]): DependencyEdge[] => {
  const knownFiles = new Set(analyses.map((a) => normalize(a.path)));
  const edges: DependencyEdge[] = [];

  for (const analysis of analyses) {
    const source = normalize(analysis.path);

    for (const imp of analysis.imports) {
      const target = resolveImportTarget(source, imp.module, knownFiles);

      if (target && target !== source) {
        edges.push({ source, target });
      }
    }
  }

  return edges;
};