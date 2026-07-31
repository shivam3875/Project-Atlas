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















// import { SyntaxKind } from "ts-morph";
// import type {
//   SourceFile,
//   FunctionDeclaration,
//   ArrowFunction,
//   FunctionExpression,
//   ParameterDeclaration,
//   PropertyAccessExpression,
// } from "ts-morph";
// import type { FunctionInfo } from "../../../types/analysis";

// const extractParams = (params: ParameterDeclaration[]): string[] =>
//   params.map((p) => p.getName());

// /**
//  * Extracts all function calls made within the body of a function,
//  * preserving the exact sequence in which they appear in the code.
//  */
// // const extractUsedFunctions = (
// //   node: FunctionDeclaration | ArrowFunction | FunctionExpression
// // ): string[] => {
// //   const usedFunctions: string[] = [];
  
// //   // getDescendantsOfKind traverses the AST in depth-first order, 
// //   // ensuring the sequence of calls is perfectly preserved.
// //   const callExpressions = node.getDescendantsOfKind(SyntaxKind.CallExpression);

// //   for (const callExpr of callExpressions) {
// //     // getExpression() captures both standalone functions ('myFunc') 
// //     // and object methods ('console.log', 'obj.method')
// //     const expression = callExpr.getExpression();
// //     usedFunctions.push(expression.getText());
// //   }

// //   return usedFunctions;
// // };
// const extractUsedFunctions = (
//   node: FunctionDeclaration | ArrowFunction | FunctionExpression
// ): string[] => {
//   const usedFunctions: string[] = [];
//   const callExpressions = node.getDescendantsOfKind(SyntaxKind.CallExpression);

//   for (const callExpr of callExpressions) {

//     // 1. CATCH BLOCK CHECK: Agar ye call catch block ke andar hai, toh isko ignore karein
//     const isInsideCatch = callExpr.getFirstAncestorByKind(SyntaxKind.CatchClause);
//     if (isInsideCatch) {
//       continue;
//     }


//     const expression = callExpr.getExpression();

//     // Case: file.method() or this.method()
//     if (expression.isKind(SyntaxKind.PropertyAccessExpression)) {
//       const propertyAccess = expression as PropertyAccessExpression;
      
//       // Get the object part (e.g., 'file' or 'this')
//       const caller = propertyAccess.getExpression();

//       // 2. CONSOLE CHECK: Agar caller 'console' hai (e.g., console.log, console.error), toh ignore karein
//       if (caller.getText() === "console") {
//         continue;
//       }

//       const methodName = propertyAccess.getName();

//       // Try to get a meaningful type name for the caller
//       // If it's 'this', it will return the class name; 
//       // if it's a variable, it will return the variable's type.
//       const callerTypeName = caller.getType().getSymbol()?.getName() || caller.getText();

//       usedFunctions.push(`${callerTypeName}.${methodName}`);
//     } 
//     // Case: standaloneFunction()
//     else {
//       usedFunctions.push(expression.getText());
//     }
//   }

//   return usedFunctions;
// };

// const buildFunctionInfo = (
//   name: string,
//   node: FunctionDeclaration | ArrowFunction | FunctionExpression,
//   isExported: boolean
// ): FunctionInfo => ({
//   name,
//   parameters: extractParams(node.getParameters()),
//   isAsync: node.isAsync(),
//   isExported,
//   returnType: node.getReturnTypeNode()?.getText() ?? "unknown",
//   usedFunctions: extractUsedFunctions(node),
// });

// export const analyzeFunctions = (sourceFile: SourceFile): FunctionInfo[] => {
//   const functions: FunctionInfo[] = [];

//   // function createUser(name, email) {}
//   for (const fn of sourceFile.getFunctions()) {
//     functions.push(
//       buildFunctionInfo(fn.getName() || "anonymous", fn, fn.isExported())
//     );
//   }

//   // const login = async () => {}  /  export const logout = () => {}  /  const x = function() {}
//   for (const varStatement of sourceFile.getVariableStatements()) {
//     const isExported = varStatement.isExported();

//     for (const decl of varStatement.getDeclarations()) {
//       const initializer = decl.getInitializer();
//       if (!initializer) continue;

//       const arrowFn = initializer.asKind(SyntaxKind.ArrowFunction);
//       if (arrowFn) {
//         functions.push(buildFunctionInfo(decl.getName(), arrowFn, isExported));
//         continue;
//       }

//       const fnExpr = initializer.asKind(SyntaxKind.FunctionExpression);
//       if (fnExpr) {
//         functions.push(buildFunctionInfo(decl.getName(), fnExpr, isExported));
//       }
//     }
//   }

//   return functions;
// };