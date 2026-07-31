import type { ApiMechanicalContext } from "../context/ApiContextBuilder";

export const buildApiEndpointPrompt = (
  context: ApiMechanicalContext
): string => `
You are a senior backend engineer documenting an API endpoint.

ENDPOINT: ${context.method} ${context.path}
CONTROLLER: ${context.controller ?? "none detected"}
HANDLER: ${context.handlerName}
MIDDLEWARE: ${context.middleware.length > 0 ? context.middleware.join(", ") : "none"}
REQUEST PARAMETERS: ${context.requestType}
RETURN TYPE: ${context.responseType}
${context.featureName ? `BELONGS TO FEATURE: ${context.featureName}` : ""}

Respond with ONLY a valid JSON object (no markdown fences, no commentary):

{
  "purpose": "one sentence describing what this endpoint does",
  "authenticationRequired": true or false (infer from middleware names, e.g. authMiddleware/verifyJWT),
  "authenticationNotes": "explanation of the auth mechanism if applicable, or 'No authentication required' if not",
  "validationNotes": "what validation likely happens based on middleware/parameters, or 'No explicit validation detected'",
  "commonErrors": ["likely error scenario 1", "likely error scenario 2"],
  "businessRules": ["business rule or constraint this endpoint likely enforces"]
}

Rules:
- Only infer authenticationRequired from the middleware list provided — do not assume
- If middleware list is empty, authenticationRequired must be false
- Base businessRules on the endpoint's method/path semantics (e.g. DELETE likely requires ownership check)
- Do not invent specific implementation details you cannot infer from the given metadata
`.trim();