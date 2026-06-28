import type { FileContext } from "../../../types/documentation";

export const generateFilePrompt = (context: FileContext): string => `
You are a senior software architect writing technical documentation.

Analyze the following file metadata and generate clear markdown documentation.

FILE METADATA:
- File: ${context.fileName}
- Path: ${context.filePath}
- Type: ${context.fileType}

FUNCTIONS (${context.functions.length}):
${context.functions.length > 0
  ? context.functions.map((f) =>
      `- ${f.isAsync ? "async " : ""}${f.name}(${f.parameters.join(", ")}) → ${f.returnType}`
    ).join("\n")
  : "- None"}

CLASSES (${context.classes.length}):
${context.classes.length > 0
  ? context.classes.map((c) =>
      `- ${c.name}\n  Methods: ${c.methods.join(", ")}`
    ).join("\n")
  : "- None"}

REACT COMPONENTS (${context.reactComponents.length}):
${context.reactComponents.length > 0
  ? context.reactComponents.map((rc) =>
      `- ${rc.name} | Props: ${rc.props.join(", ") || "none"} | Hooks: ${rc.hooksUsed.join(", ") || "none"}`
    ).join("\n")
  : "- None"}

EXPRESS ROUTES (${context.routes.length}):
${context.routes.length > 0
  ? context.routes.map((r) => `- ${r.method} ${r.path} → ${r.handlerName}`).join("\n")
  : "- None"}

EXPORTS:
${context.exports.length > 0
  ? context.exports.map((e) => `- [${e.type}] ${e.name}`).join("\n")
  : "- None"}

DEPENDENCY CONTEXT:
- Used by: ${context.incomingDependencies.length > 0 ? context.incomingDependencies.join(", ") : "nothing"}
- Depends on: ${context.outgoingDependencies.length > 0 ? context.outgoingDependencies.join(", ") : "nothing"}

Generate markdown documentation with EXACTLY this structure:

# ${context.fileName}

**Type:** [file type]

## Responsibilities
[2-3 sentences describing what this file does]

## Public API
[List exported functions, classes, or components with one-line descriptions]

## Dependencies
[What this file imports and why]

## Used By
[What files depend on this file]

${context.routes.length > 0 ? `## API Endpoints
[List each route with method, path, handler, and purpose]` : ""}

${context.reactComponents.length > 0 ? `## React Components
[List each component with props and hooks]` : ""}

## Architecture Notes
[How this file fits into the broader system]

## Usage Example
\`\`\`typescript
[A realistic import and usage example]
\`\`\`

Rules:
- Be concise and precise
- Do not invent behavior not implied by the metadata
- Write for a developer who has never seen this codebase
`.trim();