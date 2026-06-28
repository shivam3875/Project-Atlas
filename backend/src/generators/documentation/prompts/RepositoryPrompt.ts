import type { RepositoryContext } from "../../../types/documentation";

export const generateRepositoryPrompt = (context: RepositoryContext): string => `
You are a senior software architect writing technical documentation.

Analyze the following repository metadata and generate a comprehensive README-style documentation.

REPOSITORY METADATA:
- Project: ${context.projectName}
- Total Files: ${context.totalFiles}
- Total Functions: ${context.totalFunctions}
- Total Classes: ${context.totalClasses}

TECHNOLOGIES DETECTED:
${context.technologies.length > 0 ? context.technologies.map((t) => `- ${t}`).join("\n") : "- Unknown"}

MODULES:
${context.modules.length > 0 ? context.modules.map((m) => `- ${m}`).join("\n") : "- None detected"}

API ENDPOINTS (${context.routes.length}):
${context.routes.length > 0
  ? context.routes.map((r) => `- ${r.method} ${r.path}`).join("\n")
  : "- None"}

REACT COMPONENTS (${context.reactComponents.length}):
${context.reactComponents.length > 0
  ? context.reactComponents.map((c) => `- ${c}`).join("\n")
  : "- None"}

DEPENDENCY RELATIONSHIPS (sample):
${context.topLevelDependencies.slice(0, 20).map((e) => `- ${e.source} → ${e.target}`).join("\n")}

Generate markdown documentation with EXACTLY this structure:

# ${context.projectName}

## Overview
[2-3 sentences describing what this project does]

## Tech Stack
[List detected technologies with one-line descriptions]

## Architecture Overview
[Describe the high-level architecture based on modules and dependencies]

## Modules
[List each module with its responsibility]

${context.routes.length > 0 ? `## API Summary
[List all endpoints grouped by module]` : ""}

${context.reactComponents.length > 0 ? `## Frontend Components
[List key React components]` : ""}

## Data Flow
[How a typical request flows through the system]

## Project Structure
[High level folder structure and what each folder contains]

## Getting Started
[Generic but realistic getting started steps based on detected technologies]

Rules:
- Be concise and precise
- Do not invent behavior not implied by the metadata
- Write for a developer who has never seen this codebase
- Base architecture notes on actual dependency relationships provided
`.trim();