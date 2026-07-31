import type { DatabaseMechanicalContext } from "../context/DatabaseContextBuilder";

export const buildDatabasePrompt = (
  context: DatabaseMechanicalContext
): string => `
You are a senior backend engineer documenting a database collection.

COLLECTION: ${context.collectionName}
FIELDS: ${context.fields.length > 0
  ? context.fields.map((f) => `${f.name}: ${f.type}`).join(", ")
  : "fields not detected"}
REFERENCED BY REPOSITORIES: ${context.referencedByRepositories.join(", ") || "none detected"}
REFERENCED BY SERVICES: ${context.referencedByServices.join(", ") || "none detected"}
${context.featureName ? `BELONGS TO FEATURE: ${context.featureName}` : ""}

Respond with ONLY a valid JSON object (no markdown fences, no commentary):

{
  "purpose": "one sentence describing what this collection stores",
  "businessRole": "2-3 sentences on this collection's role in the system based on which repositories/services use it",
  "commonOperations": ["likely operation 1, e.g. create user on signup", "likely operation 2"],
  "bestPractices": ["practice relevant to this specific collection, e.g. indexing on a frequently queried field"]
}

Rules:
- Base businessRole strictly on the repositories/services listed — do not invent unrelated use cases
- If fields are not detected, do not fabricate field-specific advice
- Write for a developer who needs to safely query or modify this collection
`.trim();