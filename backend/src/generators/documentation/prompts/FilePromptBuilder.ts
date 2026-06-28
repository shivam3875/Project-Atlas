import type { FileDocumentationContext } from "../../../types/documentation";

export const buildFilePrompt = (context: FileDocumentationContext): string => `
You are a senior software architect writing technical documentation.

Your task is to document the ROLE of a source file in a software system.
Do NOT explain code line by line.
Explain what this file IS and what it DOES in the architecture.

FILE:
- Name: ${context.fileName}
- Path: ${context.path}

FUNCTION SUMMARIES (what this file can do):
${context.functionSummaries.length > 0
  ? context.functionSummaries.map((s) => `- ${s}`).join("\n")
  : "- No functions"}

IMPORTS (what this file depends on):
${context.imports.length > 0
  ? context.imports.map((i) => `- ${i.name} from "${i.module}"`).join("\n")
  : "- None"}

EXPORTS (what this file exposes):
${context.exports.length > 0
  ? context.exports.map((e) => `- [${e.type}] ${e.name}`).join("\n")
  : "- None"}

USED BY (files that import this file):
${context.incomingDependencies.length > 0
  ? context.incomingDependencies.map((d) => `- ${d}`).join("\n")
  : "- Nothing (entry point or isolated)"}

DEPENDS ON (files this file imports):
${context.outgoingDependencies.length > 0
  ? context.outgoingDependencies.map((d) => `- ${d}`).join("\n")
  : "- Nothing (no internal dependencies)"}

Generate markdown documentation with EXACTLY this structure:

# ${context.fileName}

## Responsibilities
[2-3 sentences: what is this file responsible for in the system?]

## Public API
[List each exported function/class with one-line description from the summaries]

## Dependencies
[What does this file need to work? List internal + external dependencies]

## Architectural Role
[Where does this file sit in the system? Controller? Service? Repository? Utility?
How does it connect to the rest of the codebase?]

## Used By
[Which parts of the system depend on this file?]

## Usage Notes
[Any important notes for a developer using or modifying this file]

Rules:
- Focus on the file's role, not implementation details
- Use the function summaries to understand capability, not to explain code
- Base architectural role on the dependency relationships provided
- Write for a developer who has never seen this codebase
`.trim();