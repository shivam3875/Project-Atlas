import { Project } from "ts-morph";
import path from "path"; // Import add karein
import type { SourceFile } from "ts-morph";
import type {
  FileAnalysis,
  ImportInfo,
  ExportInfo,
  FunctionInfo,
  ClassInfo,
  ReactComponentInfo,
  RouteInfo,
} from "../../types/analysis";
import { analyzeImports } from "./analyzers/ImportAnalyzer";
import { analyzeExports } from "./analyzers/ExportAnalyzer";
import { analyzeFunctions } from "./analyzers/FunctionAnalyzer";
import { analyzeClasses } from "./analyzers/ClassAnalyzer";
import { analyzeReactComponents } from "./analyzers/ReactAnalyzer";
import { analyzeRoutes } from "./analyzers/ExpressAnalyzer";

interface AnalyzerDependencies {
  importAnalyzer: (sourceFile: SourceFile) => ImportInfo[];
  exportAnalyzer: (sourceFile: SourceFile) => ExportInfo[];
  functionAnalyzer: (sourceFile: SourceFile) => FunctionInfo[];
  classAnalyzer: (sourceFile: SourceFile) => ClassInfo[];
  reactAnalyzer: (sourceFile: SourceFile) => ReactComponentInfo[];
  expressAnalyzer: (sourceFile: SourceFile) => RouteInfo[];
}

const defaultDependencies: AnalyzerDependencies = {
  importAnalyzer: analyzeImports,
  exportAnalyzer: analyzeExports,
  functionAnalyzer: analyzeFunctions,
  classAnalyzer: analyzeClasses,
  reactAnalyzer: analyzeReactComponents,
  expressAnalyzer: analyzeRoutes,
};

export class ASTAnalyzer {
  private project: Project;
  private dependencies: AnalyzerDependencies;

  constructor(dependencies: AnalyzerDependencies = defaultDependencies,
    tsConfigPath: string = "tsconfig.json" // Default path set kar diya
  ) {

    const absoluteTsConfigPath = path.resolve(process.cwd(), tsConfigPath);

    this.project = new Project({
      tsConfigFilePath: absoluteTsConfigPath,
    });
    this.dependencies = dependencies;
  }

  analyzeFile(filePath: string): FileAnalysis {
    let sourceFile: SourceFile;

    try {
      sourceFile = this.project.addSourceFileAtPath(filePath);
    } catch (err) {
      throw new Error(`Failed to load file "${filePath}": ${(err as Error).message}`);
    }

    return {
      path: filePath,
      imports: this.dependencies.importAnalyzer(sourceFile),
      exports: this.dependencies.exportAnalyzer(sourceFile),
      functions: this.dependencies.functionAnalyzer(sourceFile),
      classes: this.dependencies.classAnalyzer(sourceFile),
      reactComponents: this.dependencies.reactAnalyzer(sourceFile),
      routes: this.dependencies.expressAnalyzer(sourceFile),
    };
  }
}