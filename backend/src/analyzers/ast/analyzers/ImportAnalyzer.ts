import type { SourceFile } from "ts-morph";
import type { ImportInfo } from "../../../types/analysis";

export const analyzeImports = (sourceFile: SourceFile): ImportInfo[] => {
  const imports: ImportInfo[] = [];

  const importDeclarations = sourceFile.getImportDeclarations();

  for (const importDecl of importDeclarations) {
    const module = importDecl.getModuleSpecifierValue();

    // Default import: import React from "react"
    const defaultImport = importDecl.getDefaultImport();
    if (defaultImport) {
      imports.push({ name: defaultImport.getText(), module });
    }

    // Namespace import: import * as path from "path"
    const namespaceImport = importDecl.getNamespaceImport();
    if (namespaceImport) {
      imports.push({ name: namespaceImport.getText(), module });
    }

    // Named imports: import { useState, useEffect } from "react"
    const namedImports = importDecl.getNamedImports();
    for (const named of namedImports) {
      imports.push({ name: named.getName(), module });
    }
  }

  return imports;
};