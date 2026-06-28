import type { SourceFile } from "ts-morph";
import type { ExportInfo } from "../../../types/analysis";

export const analyzeExports = (sourceFile: SourceFile): ExportInfo[] => {
  const exports: ExportInfo[] = [];

  for (const exportAssignment of sourceFile.getExportAssignments()) {
    if (!exportAssignment.isExportEquals()) {
      exports.push({
        type: "default",
        name: exportAssignment.getExpression().getText(),
      });
    }
  }

  for (const fn of sourceFile.getFunctions()) {
    if (fn.isDefaultExport()) {
      exports.push({ type: "default", name: fn.getName() || "anonymous" });
    } else if (fn.isExported()) {
      exports.push({ type: "named", name: fn.getName() || "anonymous" });
    }
  }

  for (const cls of sourceFile.getClasses()) {
    if (cls.isDefaultExport()) {
      exports.push({ type: "default", name: cls.getName() || "anonymous" });
    } else if (cls.isExported()) {
      exports.push({ type: "named", name: cls.getName() || "anonymous" });
    }
  }

  for (const varStatement of sourceFile.getVariableStatements()) {
    if (varStatement.isExported()) {
      for (const decl of varStatement.getDeclarations()) {
        exports.push({ type: "named", name: decl.getName() });
      }
    }
  }

  for (const iface of sourceFile.getInterfaces()) {
    if (iface.isExported()) {
      exports.push({ type: "named", name: iface.getName() });
    }
  }

  for (const exportDecl of sourceFile.getExportDeclarations()) {
    for (const named of exportDecl.getNamedExports()) {
      exports.push({ type: "named", name: named.getName() });
    }
  }

  // Dedup: same export can be legitimately detected by two different paths
  // (e.g. a class declared separately from its `export default identifier;`)
  const seen = new Set<string>();
  return exports.filter((exp) => {
    const key = `${exp.type}:${exp.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};