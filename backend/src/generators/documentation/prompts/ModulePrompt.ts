import type { ModuleContext } from "../../../types/documentation";

export const generateModulePrompt = (context: ModuleContext): string => `
You are a senior software architect writing technical documentation.

Analyze the following module metadata and generate clear markdown documentation.

MODULE METADATA:
- Module Name: ${context.moduleName}
- Module Type: ${context.moduleType}

FILES (${context.files.length}):
${context.files.map((f) => `- ${f}`).join("\n")}

CLASSES (${context.classes.length}):
${context.classes.length > 0 ? context.classes.map((c) => `- ${c}`).join("\n") : "- None"}

FUNCTIONS (${context.functions.length}):
${context.functions.length > 0 ? context.functions.map((f) => `- ${f}`).join("\n") : "- None"}

API ROUTES (${context.routes.length}):
${context.routes.length > 0
  ? context.routes.map((r) => `- ${r.method} ${r.path} → ${r.handlerName}`).join("\n")
  : "- None"}

CROSS-MODULE DEPENDENCIES:
- Consumed by: ${context.incomingDependencies.length > 0 ? context.incomingDependencies.join(", ") : "nothing"}
- Depends on: ${context.outgoingDependencies.length > 0 ? context.outgoingDependencies.join(", ") : "nothing"}

Generate markdown documentation with EXACTLY this structure:

# ${context.moduleName} Module

## Overview
[2-3 sentences describing the module's purpose]

## Files
[List each file with one-line description]

## Public API
[Key classes and functions exposed by this module]

${context.routes.length > 0 ? `## API Endpoints
[List each route with method, path, and purpose]` : ""}

## Dependencies
[Other modules this module depends on]

## Consumers
[Other modules that depend on this module]

## Data Flow
[How data moves through this module, step by step]

## Architecture Notes
[How this module fits into the broader system]

Rules:
- Be concise and precise
- Do not invent behavior not implied by the metadata
- Write for a developer who has never seen this codebase
`.trim();