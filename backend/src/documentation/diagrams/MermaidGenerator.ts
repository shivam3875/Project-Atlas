import type { ArchitectureContext } from "../models/ArchitectureContext";

export class MermaidGenerator {
  // Feature dependency graph as a Mermaid flowchart
  static generateFeatureDependencyDiagram(
    context: ArchitectureContext
  ): string {
    const lines: string[] = ["graph TD"];

    // Declare every feature as a node first (handles isolated features with no edges)
    for (const feature of context.features) {
      const nodeId = this.sanitizeId(feature.name);
      lines.push(`    ${nodeId}["${feature.name}"]`);
    }

    // Draw edges
    for (const edge of context.featureDependencyGraph) {
      const sourceId = this.sanitizeId(edge.source);
      const targetId = this.sanitizeId(edge.target);
      const label = edge.relation;
      lines.push(`    ${sourceId} -->|${label}| ${targetId}`);
    }

    return lines.join("\n");
  }

  // Layered architecture as a simple top-down flowchart
  static generateLayeredArchitectureDiagram(
    context: ArchitectureContext
  ): string {
    const lines: string[] = ["graph TD"];
    lines.push(`    Client["Client"]`);
    lines.push(`    Client --> Routes["Routes"]`);
    lines.push(`    Routes --> Controllers["Controllers (${context.layers.find((l) => l.name === "Controllers")?.count ?? 0})"]`);
    lines.push(`    Controllers --> Services["Services (${context.layers.find((l) => l.name === "Services")?.count ?? 0})"]`);
    lines.push(`    Services --> Repositories["Repositories (${context.layers.find((l) => l.name === "Repositories")?.count ?? 0})"]`);
    lines.push(`    Repositories --> Database["Database"]`);

    if (context.externalApis.length > 0) {
      lines.push(`    Services --> External["External APIs"]`);
      for (const api of context.externalApis) {
        const apiId = this.sanitizeId(api.name);
        lines.push(`    External --> ${apiId}["${api.name}"]`);
      }
    }

    return lines.join("\n");
  }

  // Generic dependency graph (entity-level, from full DependencyEdge data)
  static generateEntityDependencyDiagram(
    edges: { source: string; target: string }[]
  ): string {
    const lines: string[] = ["graph LR"];

    for (const edge of edges) {
      const sourceLabel = this.shortLabel(edge.source);
      const targetLabel = this.shortLabel(edge.target);
      const sourceId = this.sanitizeId(edge.source);
      const targetId = this.sanitizeId(edge.target);
      lines.push(`    ${sourceId}["${sourceLabel}"] --> ${targetId}["${targetLabel}"]`);
    }

    return lines.join("\n");
  }

  private static sanitizeId(name: string): string {
    // Mermaid node IDs can't contain spaces/special chars
    return name.replace(/[^a-zA-Z0-9]/g, "_");
  }

  private static shortLabel(filePath: string): string {
    return filePath.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? filePath;
  }
}