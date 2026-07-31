import { Node, SyntaxKind } from "ts-morph";
import type { SourceFile, CallExpression } from "ts-morph";
import type { RouteInfo } from "../../../types/analysis";

const ROUTE_OBJECTS = ["router", "app"];
const HTTP_METHODS = ["get", "post", "put", "delete", "patch"];

const extractPath = (callExpr: CallExpression): string | null => {
  const args = callExpr.getArguments();
  if (args.length === 0) return null;

  const pathArg = args[0];
  if (Node.isStringLiteral(pathArg)) {
    return pathArg.getLiteralValue();
  }

  return null;
};

const extractHandlerName = (callExpr: CallExpression): string => {
  const args = callExpr.getArguments();

  // Path is always arg 0. Last arg is treated as the real handler —
  // anything in between (authMiddleware, validateInput, etc.) is middleware, ignored for now.
  if (args.length < 2) return "anonymous";

  const handlerArg = args[args.length - 1];

  if (Node.isIdentifier(handlerArg)) {
    return handlerArg.getText();
  }

  if (Node.isPropertyAccessExpression(handlerArg)) {
    return handlerArg.getText();
  }

  return "anonymous"; // inline arrow/function expression handler
};


const extractMiddlewareNames = (callExpr: CallExpression): string[] => {
  const args = callExpr.getArguments();

  // No middleware (only path + handler)
  if (args.length <= 2) return [];

  const middlewareArgs = args.slice(1, -1);

  return middlewareArgs.map((arg) => {
    if (Node.isIdentifier(arg)) {
      return arg.getText();
    }

    if (Node.isPropertyAccessExpression(arg)) {
      return arg.getText();
    }

    if (Node.isCallExpression(arg)) {
      return arg.getExpression().getText();
    }

    return "anonymous";
  });
};


export const analyzeRoutes = (sourceFile: SourceFile): RouteInfo[] => {
  const routes: RouteInfo[] = [];

  sourceFile.forEachDescendant((node) => {
    if (node.getKind() !== SyntaxKind.CallExpression) return;

    const callExpr = node.asKindOrThrow(SyntaxKind.CallExpression);
    const expression = callExpr.getExpression();

    if (!Node.isPropertyAccessExpression(expression)) return;

    const objectName = expression.getExpression().getText();
    const methodName = expression.getName();

    if (!ROUTE_OBJECTS.includes(objectName)) return;
    if (!HTTP_METHODS.includes(methodName)) return;

    const path = extractPath(callExpr);
    if (path === null) return;

    routes.push({
      method: methodName.toUpperCase(),
      path,
      handlerName: extractHandlerName(callExpr),
      middlewareNames: extractMiddlewareNames(callExpr),
    });
  });

  return routes;
};