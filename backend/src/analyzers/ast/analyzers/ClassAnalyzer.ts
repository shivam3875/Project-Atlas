import type { SourceFile } from "ts-morph";
import type { ClassInfo } from "../../../types/analysis";

export const analyzeClasses = (sourceFile: SourceFile): ClassInfo[] => {
  const classes: ClassInfo[] = [];

  for (const cls of sourceFile.getClasses()) {
    const methods: string[] = [];

    // Constructor, if one exists
    const ctor = cls.getConstructors()[0];
    if (ctor) {
      methods.push("constructor");
    }

    // Instance + static methods
    for (const method of cls.getMethods()) {
      methods.push(method.getName());
    }

    const properties = cls.getProperties().map((prop) => prop.getName());

    const extendsExpr = cls.getExtends();

    classes.push({
      name: cls.getName() || "anonymous",
      methods,
      properties,
      isExported: cls.isExported(),
      extends: extendsExpr ? extendsExpr.getText() : undefined,
    });
  }

  return classes;
};



// import { SyntaxKind } from "ts-morph";
// import type {
//   SourceFile,
//   ParameterDeclaration,
//   MethodDeclaration,
//   ArrowFunction,
// } from "ts-morph";
// import type { FunctionInfo, ClassInfo, ConstructorInfo, PropertyInfo } from "../../../types/analysis"; // Aapka purana interface

// // Helper: Parameters nikalne ke liye
// const extractParams = (params: ParameterDeclaration[]): string[] =>
//   params.map((p) => p.getName());

// // Helper: Method ya Arrow Function ko FunctionInfo mein convert karne ke liye
// const buildMethodInfo = (
//   name: string,
//   node: MethodDeclaration | ArrowFunction,
//   isExported: boolean,
// ): FunctionInfo => ({
//   name,
//   parameters: extractParams(node.getParameters()),
//   isAsync: node.isAsync(),
//   isExported,
//   returnType: node.getReturnTypeNode()?.getText() ?? "unknown",
// });

// export const analyzeClasses = (sourceFile: SourceFile): ClassInfo[] => {
//   const classes: ClassInfo[] = [];

//   for (const cls of sourceFile.getClasses()) {
//     const className = cls.getName() || "anonymous";
//     const isClassExported = cls.isExported();

//     // 1. Extract Constructors (Sabhi overloads ya default)
//     const constructorsInfo: ConstructorInfo[] = [];
//     const constructors = cls.getConstructors();

//     if (constructors.length > 0) {
//       for (const ctor of constructors) {
//         constructorsInfo.push({
//           parameters: extractParams(ctor.getParameters()),
//         });
//       }
//     } else {
//       // Agar koi constructor nahi hai, toh default empty constructor
//       constructorsInfo.push({ parameters: [] });
//     }

//     const methods: FunctionInfo[] = [];
//     const properties: PropertyInfo[] = [];

//     // 2. Extract Standard Methods (e.g., getUser() {})
//     for (const method of cls.getMethods()) {
//       methods.push(buildMethodInfo(method.getName(), method, isClassExported));
//     }

//     // 3. Extract Class Variables & Arrow Function Methods
//     for (const prop of cls.getProperties()) {
//       const initializer = prop.getInitializer();
//       const isArrowFn = initializer?.isKind(SyntaxKind.ArrowFunction);

//       // Agar property ek arrow function hai (MERN me bohot common), toh usey method maano
//       if (isArrowFn) {
//         methods.push(
//           buildMethodInfo(prop.getName(), initializer as ArrowFunction, isClassExported)
//         );
//         continue;
//       }

//       // Varna usey normal class variable (property) maano
//       properties.push({
//         name: prop.getName(),
//         type: prop.getType().getText(),
//         isStatic: prop.isStatic(),
//       });
//     }

//     const extendsExpr = cls.getExtends();

//     classes.push({
//       name: className,
//       constructors: constructorsInfo, // Alag field
//       methods,                        // Pura FunctionInfo object
//       properties,                     // Class variables ki list
//       isExported: isClassExported,
//       extends: extendsExpr ? extendsExpr.getText() : undefined,
//     });
//   }

//   return classes;
// };




// // import { SyntaxKind } from "ts-morph";
// // import type {
// //   SourceFile,
// //   ParameterDeclaration,
// //   MethodDeclaration,
// //   ArrowFunction,
// //   PropertyAccessExpression,
// // } from "ts-morph";
// // import type { FunctionInfo, ClassInfo, ConstructorInfo, PropertyInfo } from "../../../types/analysis";

// // const extractParams = (params: ParameterDeclaration[]): string[] =>
// //   params.map((p) => p.getName());

// // const extractUsedFunctions = (
// //   node: MethodDeclaration | ArrowFunction,
// //   className: string
// // ): string[] => {
// //   const usedFunctions: string[] = [];
// //   const callExpressions = node.getDescendantsOfKind(SyntaxKind.CallExpression);

// //   for (const callExpr of callExpressions) {

// //     // 1. CATCH BLOCK CHECK: Agar ye call catch block ke andar hai, toh isko ignore karein
// //     const isInsideCatch = callExpr.getFirstAncestorByKind(SyntaxKind.CatchClause);
// //     if (isInsideCatch) {
// //       continue;
// //     }

// //     const expression = callExpr.getExpression();

// //     if (expression.isKind(SyntaxKind.PropertyAccessExpression)) {
// //       const propertyAccess = expression as PropertyAccessExpression;
// //       const caller = propertyAccess.getExpression();

// //       // 2. CONSOLE CHECK: Agar caller 'console' hai (e.g., console.log, console.error), toh ignore karein
// //       if (caller.getText() === "console") {
// //         continue;
// //       }

// //       const methodName = propertyAccess.getName();

// //       // If the caller is 'this', replace it with the actual Class Name
// //       if (caller.isKind(SyntaxKind.ThisKeyword)) {
// //         usedFunctions.push(`${className}.${methodName}`);
// //       } else {
// //         // Handle other objects (e.g., file.method())
// //         const symbol = caller.getType().getSymbol();
// //         const callerTypeName = symbol ? symbol.getName() : caller.getText();
// //         usedFunctions.push(`${callerTypeName}.${methodName}`);
// //       }
// //     } else {
// //       // Handle standalone function calls
// //       usedFunctions.push(expression.getText());
// //     }
// //   }

// //   return usedFunctions;
// // };

// // const buildMethodInfo = (
// //   name: string,
// //   node: MethodDeclaration | ArrowFunction,
// //   isExported: boolean,
// //   className: string
// // ): FunctionInfo => ({
// //   name,
// //   parameters: extractParams(node.getParameters()),
// //   isAsync: node.isAsync(),
// //   isExported,
// //   returnType: node.getReturnTypeNode()?.getText() ?? "unknown",
// //   usedFunctions: extractUsedFunctions(node, className),
// // });

// // export const analyzeClasses = (sourceFile: SourceFile): ClassInfo[] => {
// //   const classes: ClassInfo[] = [];

// //   for (const cls of sourceFile.getClasses()) {
// //     const className = cls.getName() || "anonymous";
// //     const isClassExported = cls.isExported();

// //     // 1. Extract Constructors
// //     const constructorsInfo: ConstructorInfo[] = [];
// //     const constructors = cls.getConstructors();

// //     if (constructors.length > 0) {
// //       for (const ctor of constructors) {
// //         constructorsInfo.push({
// //           parameters: extractParams(ctor.getParameters()),
// //         });
// //       }
// //     } else {
// //       constructorsInfo.push({ parameters: [] });
// //     }

// //     const methods: FunctionInfo[] = [];
// //     const properties: PropertyInfo[] = [];

// //     // 2. Extract Standard Methods (e.g., getUser() {})
// //     for (const method of cls.getMethods()) {
// //       methods.push(
// //         buildMethodInfo(method.getName(), method, isClassExported, className)
// //       );
// //     }

// //     // 3. Extract Class Variables & Arrow Function Methods
// //     for (const prop of cls.getProperties()) {
// //       const initializer = prop.getInitializer();
// //       const isArrowFn = initializer?.isKind(SyntaxKind.ArrowFunction);

// //       if (isArrowFn) {
// //         methods.push(
// //           buildMethodInfo(
// //             prop.getName(),
// //             initializer as ArrowFunction,
// //             isClassExported,
// //             className
// //           )
// //         );
// //         continue;
// //       }

// //       properties.push({
// //         name: prop.getName(),
// //         type: prop.getType().getText(),
// //         isStatic: prop.isStatic(),
// //       });
// //     }

// //     const extendsExpr = cls.getExtends();

// //     classes.push({
// //       name: className,
// //       constructors: constructorsInfo,
// //       methods,
// //       properties,
// //       isExported: isClassExported,
// //       extends: extendsExpr ? extendsExpr.getText() : undefined,
// //     });
// //   }

// //   return classes;
// // };