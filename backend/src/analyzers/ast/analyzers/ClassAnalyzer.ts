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