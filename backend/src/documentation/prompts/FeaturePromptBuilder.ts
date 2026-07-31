import type { FeatureDocumentationContext } from "../models/FeatureDocumentationContext";

export const buildFeaturePrompt = (
  context: FeatureDocumentationContext
): string => `
You are a senior software architect explaining a business feature to a new developer joining the team.

FEATURE: ${context.feature}
DISCOVERY CONFIDENCE: ${Math.round(context.confidence * 100)}%

API ROUTES:
${context.routes.length > 0
  ? context.routes.map((r) => `- ${r.method} ${r.path} → ${r.handlerName}`).join("\n")
  : "- None"}

CONTROLLERS:
${context.controllers.length > 0
  ? context.controllers.map((c) => `- ${c.name} (${c.methods.join(", ")})`).join("\n")
  : "- None"}

SERVICES:
${context.services.length > 0
  ? context.services.map((s) => `- ${s.name} (${s.methods.join(", ")})`).join("\n")
  : "- None"}

REPOSITORIES:
${context.repositories.length > 0
  ? context.repositories.map((r) =>
      `- ${r.name} (${r.methods.join(", ")}) → queries: ${r.collectionsUsed.join(", ") || "none"}`
    ).join("\n")
  : "- None"}

DATABASE COLLECTIONS:
${context.collections.length > 0
  ? context.collections.map((c) => `- ${c.name}`).join("\n")
  : "- None"}

MIDDLEWARE:
${context.middleware.length > 0
  ? context.middleware.map((m) => `- ${m.name}`).join("\n")
  : "- None"}

REACT COMPONENTS/PAGES:
${context.components.length > 0
  ? context.components.map((c) => `- ${c.name} (props: ${c.props.join(", ") || "none"})`).join("\n")
  : "- None"}

EXTERNAL APIS:
${context.externalApis.length > 0
  ? context.externalApis.map((a) => `- ${a.name} (${a.category})`).join("\n")
  : "- None"}

DEPENDS ON OTHER FEATURES:
${context.dependencies.length > 0
  ? context.dependencies.map((d) => `- ${d.relation} ${d.featureName}`).join("\n")
  : "- None (no external feature dependencies)"}

USED BY OTHER FEATURES:
${context.dependents.length > 0
  ? context.dependents.map((d) => `- ${d.featureName} ${d.relation} this feature`).join("\n")
  : "- None (no other features depend on this)"}

Your task: explain the ${context.feature} feature as a complete business capability — not as a list of files.

Respond with ONLY a valid JSON object (no markdown fences, no commentary) matching this exact shape:

{
  "summary": "one sentence describing what this feature does",
  "overview": "2-3 sentences explaining the feature's purpose and role in the system",
  "responsibilities": ["responsibility 1", "responsibility 2", "..."],
  "internalFlow": [
    { "title": "flow name e.g. Login Flow", "content": "step by step description of how a request flows through this feature, e.g. Client -> Route -> Controller -> Service -> Repository -> Database" }
  ],
  "extensionGuide": "practical guidance for a developer who needs to add new functionality to this feature"
}

Rules:
- Base everything strictly on the provided metadata — do not invent routes, services, or behavior not listed above
- internalFlow should reflect the ACTUAL controllers/services/repositories listed, not generic assumptions
- If database collections are present, internalFlow should mention them
- extensionGuide should reference the actual file/class names provided, not generic advice
- Write for a developer who has never seen this codebase
`.trim();