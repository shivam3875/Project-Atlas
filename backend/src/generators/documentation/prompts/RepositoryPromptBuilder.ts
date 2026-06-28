import type { RepositoryDocumentationContext } from "../../../types/repository";

export const buildReadmePrompt = (ctx: RepositoryDocumentationContext): string => `
You are a senior software architect.
Generate a professional README.md for this project.

PROJECT: ${ctx.projectName}
STATS: ${ctx.totalFiles} files, ${ctx.totalFunctions} functions, ${ctx.totalClasses} classes

TECHNOLOGIES:
${ctx.technologies.map((t) => `- ${t}`).join("\n")}

MODULES:
${ctx.moduleSummaries.map((s) => `- ${s}`).join("\n")}

${ctx.routes.length > 0 ? `API ROUTES (${ctx.routes.length} total):
${ctx.routes.slice(0, 20).map((r) => `- ${r.method} ${r.path}`).join("\n")}` : ""}

Generate README.md with EXACTLY this structure:

# ${ctx.projectName}

## Overview
[What does this project do? 2-3 sentences]

## Tech Stack
[Technologies with one-line descriptions]

## Architecture
[High-level architecture based on modules]

## Modules
[Each module with its responsibility]

${ctx.routes.length > 0 ? `## API Summary
[Key endpoints grouped logically]` : ""}

## Getting Started
[Installation and running steps based on detected technologies]

## Project Structure
[Top-level folder descriptions]

Rules: Base everything on provided metadata. Do not invent features.
`.trim();

export const buildArchitecturePrompt = (ctx: RepositoryDocumentationContext): string => `
You are a senior software architect.
Generate Architecture.md — deep architectural documentation.

PROJECT: ${ctx.projectName}

MODULE SUMMARIES:
${ctx.moduleSummaries.map((s) => `- ${s}`).join("\n")}

DEPENDENCY RELATIONSHIPS (sample):
${ctx.topLevelEdges.map((e) => `- ${e.source} → ${e.target}`).join("\n")}

TECHNOLOGIES:
${ctx.technologies.map((t) => `- ${t}`).join("\n")}

Generate Architecture.md with EXACTLY this structure:

# ${ctx.projectName} — Architecture

## System Overview
[Overall architectural pattern: MVC? Layered? Microservices?]

## Architectural Layers
[Describe each layer and its responsibility]

## Module Architecture
[How modules relate to each other]

## Data Flow
[How a typical request flows through the system end to end]

## Dependency Architecture
[Key dependency relationships between components]

## Technology Decisions
[Why each technology based on how it's used]

## Scalability Considerations
[Based on current architecture, what scales well and what doesn't]

Rules: Base analysis on module summaries and dependency graph. Do not invent.
`.trim();

export const buildApiPrompt = (ctx: RepositoryDocumentationContext): string => `
You are a senior software architect.
Generate API.md — complete API documentation.

PROJECT: ${ctx.projectName}

ALL API ROUTES:
${ctx.routes.length > 0
  ? ctx.routes.map((r) => `- ${r.method} ${r.path}`).join("\n")
  : "- No routes detected"}

MODULE CONTEXT:
${ctx.moduleSummaries.map((s) => `- ${s}`).join("\n")}

Generate API.md with EXACTLY this structure:

# ${ctx.projectName} — API Documentation

## Overview
[What APIs does this project expose?]

## Base URL
[Typical base URL pattern]

## Authentication
[Auth pattern based on detected middleware/routes]

## Endpoints

[Group routes by module/resource. For each endpoint:]
### METHOD /path
**Purpose:** [what it does]
**Request:** [expected body/params]
**Response:** [expected response]

## Error Handling
[Common error patterns]

Rules: Only document routes that were actually detected. Do not invent endpoints.
`.trim();

export const buildDeveloperGuidePrompt = (
  ctx: RepositoryDocumentationContext
): string => `
You are a senior software architect.
Generate DeveloperGuide.md — onboarding guide for new developers.

PROJECT: ${ctx.projectName}
STATS: ${ctx.totalFiles} files, ${ctx.totalFunctions} functions

TECHNOLOGIES:
${ctx.technologies.map((t) => `- ${t}`).join("\n")}

MODULES:
${ctx.moduleSummaries.map((s) => `- ${s}`).join("\n")}

${ctx.reactComponents.length > 0 ? `FRONTEND COMPONENTS:
${ctx.reactComponents.slice(0, 15).map((c) => `- ${c}`).join("\n")}` : ""}

Generate DeveloperGuide.md with EXACTLY this structure:

# ${ctx.projectName} — Developer Guide

## Prerequisites
[Based on detected technologies]

## Setup
[Step by step local setup]

## Project Structure
[Folder by folder explanation]

## Key Concepts
[Core architectural patterns a new dev needs to understand]

## Adding a New Feature
[Step by step: where to add routes, services, models etc.]

## Code Conventions
[Based on patterns detected in the codebase]

${ctx.reactComponents.length > 0 ? `## Frontend Development
[Key React components and patterns]` : ""}

## Common Pitfalls
[Things to watch out for based on the architecture]

Rules: Make this practical. Base on actual detected structure.
`.trim();