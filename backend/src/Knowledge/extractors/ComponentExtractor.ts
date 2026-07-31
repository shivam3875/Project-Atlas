import type { ComponentEntity } from "../models/Component";
import type { IFileAnalysis } from "../../models/FileAnalysis";

export class ComponentExtractor {
  static extract(analyses: IFileAnalysis[]): ComponentEntity[] {
    const entities: ComponentEntity[] = [];

    for (const analysis of analyses) {
      for (const component of analysis.reactComponents) {
        entities.push({
          id: `${analysis.filePath}::${component.name}`,
          name: component.name,
          filePath: analysis.filePath,
          props: component.props,
          hooksUsed: component.hooksUsed,
          jsxElements: [], // not separately tracked in current FileAnalysis schema
        });
      }
    }

    return entities;
  }
}