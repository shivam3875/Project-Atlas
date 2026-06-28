import type { ModuleDocumentationContext } from "../../../types/module";

export const buildModulePrompt = (
  context: ModuleDocumentationContext
): string => `
You are a senior software architect writing technical documentation.

Your task is to document a MODULE — a high-level grouping of related subsystems.
Do NOT explain individual functions or files.
Explain what this module IS, what business capability it provides, and how it fits architecturally.

MODULE: ${context.moduleName}

SUBSYSTEMS IN THIS MODULE:
${context.subsystems.map((s) => `- ${s}`).join("\n")}

SUBSYSTEM SUMMARIES (what each subsystem does):
${context.subsystemSummaries.length > 0
  ? context.subsystemSummaries.map((s) => `- ${s}`).join("\n")
  : "- No summaries available"}

COMPONENTS DETECTED:
${context.allComponents.length > 0
  ? context.allComponents.map((c) => `- ${c}`).join("\n")
  : "- None detected"}

${context.routes.length > 0
  ? `API ROUTES:
${context.routes.map((r) => `- ${r.method} ${r.path}`).join("\n")}`
  : ""}

TECHNOLOGIES:
${context.technologies.length > 0
  ? context.technologies.map((t) => `- ${t}`).join("\n")
  : "- Unknown"}

EXTERNAL DEPENDENCIES:
${context.outgoingDependencies.length > 0
  ? context.outgoingDependencies.map((d) => `- ${d}`).join("\n")
  : "- None"}

CONSUMED BY:
${context.incomingDependencies.length > 0
  ? context.incomingDependencies.map((d) => `- ${d}`).join("\n")
  : "- Nothing (top-level module)"}

Generate markdown documentation with EXACTLY this structure:

# ${context.moduleName} Module

## Overview
[2-3 sentences: what business capability does this module provide?]

## Subsystems
[List each subsystem with one-line description from the summaries]

## Components
[Key classes and services in this module]

${context.routes.length > 0 ? `## API Endpoints
[List routes grouped by subsystem]` : ""}

## Dependencies
[What external modules/systems does this depend on?]

## Consumers
[What depends on this module?]

## Architecture
[How do the subsystems within this module relate to each other?
What is the internal data flow?]

## Technologies
[Technologies used in this module]

Rules:
- Use subsystem summaries to understand capability, not raw code
- Focus on business value and architectural role
- Write for a tech lead who needs to understand the system quickly
`.trim();