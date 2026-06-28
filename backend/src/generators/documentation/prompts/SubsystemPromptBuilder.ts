import type { SubsystemDocumentationContext } from "../../../types/subsystem";

export const buildSubsystemPrompt = (
  context: SubsystemDocumentationContext
): string => `
You are a senior software architect writing technical documentation.

Your task is to document a SUBSYSTEM — a group of related files that work together.
Do NOT explain individual functions.
Explain what this subsystem IS, what it DOES, and how it fits in the architecture.

SUBSYSTEM: ${context.subsystemName}
FOLDER: ${context.parentFolder}

FILES IN THIS SUBSYSTEM:
${context.files.map((f) => `- ${f}`).join("\n")}

COMPONENTS DETECTED:
${context.internalComponents.length > 0
  ? context.internalComponents.map((c) => `- ${c}`).join("\n")
  : "- None detected"}

FILE SUMMARIES (what each file does):
${context.fileSummaries.length > 0
  ? context.fileSummaries.map((s) => `- ${s}`).join("\n")
  : "- No summaries available yet"}

${context.routes.length > 0
  ? `API ROUTES IN THIS SUBSYSTEM:
${context.routes.map((r) => `- ${r.method} ${r.path} → ${r.handlerName}`).join("\n")}`
  : ""}

USED BY (external subsystems that depend on this):
${context.incomingDependencies.length > 0
  ? context.incomingDependencies.map((d) => `- ${d}`).join("\n")
  : "- Nothing (entry point or isolated)"}

DEPENDS ON (external subsystems this uses):
${context.outgoingDependencies.length > 0
  ? context.outgoingDependencies.map((d) => `- ${d}`).join("\n")
  : "- Nothing"}

Generate markdown documentation with EXACTLY this structure:

# ${context.subsystemName} Subsystem

## Purpose
[2-3 sentences: what is this subsystem responsible for?]

## Components
[List each file/class with one-line description from the summaries]

## Internal Flow
[How does data/control flow through this subsystem? Step by step.]

${context.routes.length > 0 ? `## API Endpoints
[List each route with method, path, and purpose]` : ""}

## Dependencies
[What does this subsystem depend on externally?]

## Consumers
[What depends on this subsystem?]

## Architectural Notes
[How does this subsystem fit into the broader system?]

Rules:
- Use file summaries to understand components, not raw code
- Focus on relationships and flow, not implementation
- Write for a developer who needs to understand the system quickly
`.trim();