import type { FunctionContext } from "../../../types/documentation";

export const generateFunctionPrompt = (context: FunctionContext): string => `
You are a senior software architect writing technical documentation.

Analyze the following function and generate clear markdown documentation.

FUNCTION METADATA:
- Name: ${context.functionName}
- File: ${context.fileName}
${context.className ? `- Class: ${context.className}` : ""}
- Async: ${context.isAsync}
- Parameters: ${context.parameters.length > 0 ? context.parameters.join(", ") : "none"}
- Return Type: ${context.returnType}

SOURCE CODE:
\`\`\`typescript
${context.sourceCode}
\`\`\`

DEPENDENCY CONTEXT:
- Used by: ${context.incomingDependencies.length > 0 ? context.incomingDependencies.join(", ") : "nothing"}
- Depends on: ${context.outgoingDependencies.length > 0 ? context.outgoingDependencies.join(", ") : "nothing"}

Generate markdown documentation with EXACTLY this structure:

### ${context.functionName}

**Purpose**
[What this function does]

**Parameters**
[Each parameter with type and description]

**Returns**
[Return value description]

**Exceptions**
[Possible errors or exceptions]

**Side Effects**
[DB writes, API calls, mutations, or "None"]

**Usage Example**
\`\`\`typescript
[Realistic usage example]
\`\`\`

Rules:
- Base your documentation on the actual source code provided
- Do not invent behavior not present in the code
- Write for a developer who has never seen this codebase
`.trim();