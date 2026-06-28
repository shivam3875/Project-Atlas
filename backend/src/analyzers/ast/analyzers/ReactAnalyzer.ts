import { Node, SyntaxKind } from "ts-morph";
import type {
  SourceFile,
  FunctionDeclaration,
  ArrowFunction,
  FunctionExpression,
  ParameterDeclaration,
} from "ts-morph";
import type { ReactComponentInfo } from "../../../types/analysis";

type ComponentNode = FunctionDeclaration | ArrowFunction | FunctionExpression;

const isPascalCase = (name: string): boolean => /^[A-Z]/.test(name);

const containsJSX = (node: Node): boolean => {
  let found = false;

  node.forEachDescendant((child) => {
    const kind = child.getKind();
    if (
      kind === SyntaxKind.JsxElement ||
      kind === SyntaxKind.JsxSelfClosingElement ||
      kind === SyntaxKind.JsxFragment
    ) {
      found = true;
    }
  });

  return found;
};

const extractJsxElements = (node: Node): string[] => {
  const elements = new Set<string>();

  node.forEachDescendant((child) => {
    const kind = child.getKind();

    if (kind === SyntaxKind.JsxSelfClosingElement) {
      elements.add(
        child.asKindOrThrow(SyntaxKind.JsxSelfClosingElement).getTagNameNode().getText()
      );
    }

    if (kind === SyntaxKind.JsxOpeningElement) {
      elements.add(
        child.asKindOrThrow(SyntaxKind.JsxOpeningElement).getTagNameNode().getText()
      );
    }
  });

  return Array.from(elements);
};

const extractHooks = (node: Node): string[] => {
  const hooks = new Set<string>();

  node.forEachDescendant((child) => {
    if (child.getKind() === SyntaxKind.CallExpression) {
      const callExpr = child.asKindOrThrow(SyntaxKind.CallExpression);
      const expression = callExpr.getExpression();

      if (Node.isIdentifier(expression) && /^use[A-Z]/.test(expression.getText())) {
        hooks.add(expression.getText());
      }
    }
  });

  return Array.from(hooks);
};

const extractProps = (params: ParameterDeclaration[]): string[] => {
  if (params.length === 0) return [];

  const nameNode = params[0].getNameNode();

  if (Node.isObjectBindingPattern(nameNode)) {
    return nameNode.getElements().map((el) => el.getName());
  }

  return [];
};

const buildComponentInfo = (name: string, node: ComponentNode): ReactComponentInfo => ({
  name,
  props: extractProps(node.getParameters()),
  hooksUsed: extractHooks(node),
  jsxElements: extractJsxElements(node),
});

export const analyzeReactComponents = (sourceFile: SourceFile): ReactComponentInfo[] => {
  const components: ReactComponentInfo[] = [];

  // function LoginPage() {}
  for (const fn of sourceFile.getFunctions()) {
    const name = fn.getName();
    if (name && isPascalCase(name) && containsJSX(fn)) {
      components.push(buildComponentInfo(name, fn));
    }
  }

  // const UserCard = ({ name, email }) => {}
  for (const varStatement of sourceFile.getVariableStatements()) {
    for (const decl of varStatement.getDeclarations()) {
      const name = decl.getName();
      if (!isPascalCase(name)) continue;

      const initializer = decl.getInitializer();
      if (!initializer) continue;

      const arrowFn = initializer.asKind(SyntaxKind.ArrowFunction);
      if (arrowFn && containsJSX(arrowFn)) {
        components.push(buildComponentInfo(name, arrowFn));
        continue;
      }

      const fnExpr = initializer.asKind(SyntaxKind.FunctionExpression);
      if (fnExpr && containsJSX(fnExpr)) {
        components.push(buildComponentInfo(name, fnExpr));
      }
    }
  }

  return components;
};