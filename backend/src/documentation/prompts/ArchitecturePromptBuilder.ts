import type { ArchitectureContext } from "../models/ArchitectureContext";

export const buildArchitecturePrompt = (
  context: ArchitectureContext
): string => `
You are a senior software architect writing a system architecture document.

PROJECT: ${context.projectName}
TOTAL FILES: ${context.totalFiles}

DETECTED FEATURES (${context.features.length}):
${context.features
  .map((f) => `- ${f.name}: ${f.routeCount} routes, ${f.serviceCount} services (confidence: ${Math.round(f.confidence * 100)}%)`)
  .join("\n")}

ARCHITECTURAL LAYERS:
${context.layers
  .map((l) => `- ${l.name}: ${l.count} (e.g. ${l.examples.join(", ") || "none"})`)
  .join("\n")}

EXTERNAL INTEGRATIONS:
${context.externalApis.length > 0
  ? context.externalApis
      .map((a) => `- ${a.name} (${a.category}) — used by: ${a.usedByFeatures.join(", ") || "unattributed"}`)
      .join("\n")
  : "- None detected"}

DATABASES/COLLECTIONS:
${context.databases.length > 0
  ? context.databases
      .map((d) => `- ${d.name} — used by: ${d.usedByFeatures.join(", ") || "unattributed"}`)
      .join("\n")
  : "- None detected"}

FEATURE RELATIONSHIPS:
${context.featureDependencyGraph.length > 0
  ? context.featureDependencyGraph
      .map((e) => `- ${e.source} ${e.relation} ${e.target}`)
      .join("\n")
  : "- No cross-feature dependencies detected"}

Respond with ONLY a valid JSON object (no markdown fences, no commentary) matching this exact shape:

{
  "systemOverview": "2-3 sentences describing the system as a whole",
  "layeredArchitecture": "explanation of the architectural layers and how they relate",
  "dataFlow": "explanation of how a typical request flows through the system end to end",
  "featureRelationships": "explanation of how the detected features relate to and depend on each other",
  "externalIntegrations": "explanation of external services used and why",
  "bestPractices": ["practice 1", "practice 2", "..."],
  "scalabilityNotes": "observations about what scales well and what might need attention based on the current architecture"
}

Rules:
- Base everything strictly on the provided metadata — do not invent features, layers, or integrations not listed
- featureRelationships must reference the actual feature names and relations listed above
- scalabilityNotes should be grounded in actual layer counts and dependency patterns, not generic advice
- Write for a senior engineer evaluating this codebase for the first time
`.trim();