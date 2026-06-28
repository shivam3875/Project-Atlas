import { SyntaxKind } from "ts-morph";
import type {
  SourceFile,
  FunctionDeclaration,
  ArrowFunction,
  FunctionExpression,
  ParameterDeclaration,
} from "ts-morph";
import type { FunctionInfo } from "../../../types/analysis";

const extractParams = (params: ParameterDeclaration[]): string[] =>
  params.map((p) => p.getName());

const buildFunctionInfo = (
  name: string,
  node: FunctionDeclaration | ArrowFunction | FunctionExpression,
  isExported: boolean
): FunctionInfo => ({
  name,
  parameters: extractParams(node.getParameters()),
  isAsync: node.isAsync(),
  isExported,
  returnType: node.getReturnTypeNode()?.getText() ?? "unknown",
});

export const analyzeFunctions = (sourceFile: SourceFile): FunctionInfo[] => {
  const functions: FunctionInfo[] = [];

  // function createUser(name, email) {}
  for (const fn of sourceFile.getFunctions()) {
    functions.push(buildFunctionInfo(fn.getName() || "anonymous", fn, fn.isExported()));
  }

  // const login = async () => {}  /  export const logout = () => {}  /  const x = function() {}
  for (const varStatement of sourceFile.getVariableStatements()) {
    const isExported = varStatement.isExported();

    for (const decl of varStatement.getDeclarations()) {
      const initializer = decl.getInitializer();
      if (!initializer) continue;

      const arrowFn = initializer.asKind(SyntaxKind.ArrowFunction);
      if (arrowFn) {
        functions.push(buildFunctionInfo(decl.getName(), arrowFn, isExported));
        continue;
      }

      const fnExpr = initializer.asKind(SyntaxKind.FunctionExpression);
      if (fnExpr) {
        functions.push(buildFunctionInfo(decl.getName(), fnExpr, isExported));
      }
    }
  }

  return functions;
};