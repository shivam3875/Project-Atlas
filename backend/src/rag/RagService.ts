// import { RetrievalEngine } from "./RetrievalEngine";
// import { RagContextBuilder } from "./RagContextBuilder";
// import { createAIProvider } from "../providers/ai/AIProviderFactory";
// import type { AIProvider } from "../providers/ai/AIProvider";

// export interface RagAnswer {
//   answer: string;
//   sources: { type: string; feature: string | null }[];
// }

// export class RagService {
//   private aiProvider: AIProvider;

//   constructor(aiProvider?: AIProvider) {
//     this.aiProvider = aiProvider ?? createAIProvider();
//   }

//   async ask(projectId: string, question: string): Promise<RagAnswer> {
//     // Step 1: retrieve relevant docs — no AI involved
//     const documents = await RetrievalEngine.retrieve(projectId, question);

//     if (documents.length === 0) {
//       return {
//         answer: "I couldn't find relevant documentation to answer this question. Try rephrasing, or make sure documentation has been generated for this project.",
//         sources: [],
//       };
//     }

//     // Step 2: build bounded context
//     const context = RagContextBuilder.build(documents);

//     // Step 3: single AI call to answer
//     const prompt = `
// You are a helpful assistant answering questions about a codebase using only the documentation provided below.

// DOCUMENTATION CONTEXT:
// ${context}

// QUESTION: ${question}

// Rules:
// - Answer ONLY using the context provided above
// - If the context doesn't contain enough information, say so clearly — do not guess
// - Be concise and direct
// - Reference specific features/routes/services by name when relevant
// `.trim();

//     const answer = await this.aiProvider.generate(prompt);

//     return {
//       answer,
//       sources: documents.map((d) => ({ type: d.type, feature: d.feature })),
//     };
//   }
// }



import { RetrievalEngine } from "./RetrievalEngine";
import { RagContextBuilder } from "./RagContextBuilder";
import { createAIProvider } from "../providers/ai/AIProviderFactory";
import type { AIProvider } from "../providers/ai/AIProvider";

export interface RagAnswer {
  answer: string;
  sources: { type: string; feature: string | null }[];
}

export class RagService {
  private aiProvider: AIProvider;

  constructor(aiProvider?: AIProvider) {
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async ask(projectId: string, question: string): Promise<RagAnswer> {
    // Step 1: retrieve relevant docs — no AI involved
    const documents = await RetrievalEngine.retrieve(projectId, question);

    if (documents.length === 0) {
      return {
        answer: "I couldn't find relevant documentation to answer this question. Try rephrasing, or make sure documentation has been generated for this project.",
        sources: [],
      };
    }

    // Step 2: build bounded context
    const context = RagContextBuilder.build(documents);

    // Step 3: single AI call to answer with strong formatting instructions
    const prompt = `
You are a helpful expert assistant answering questions about a codebase using only the documentation provided below.

DOCUMENTATION CONTEXT:
${context}

QUESTION: ${question}

Rules for your response format:
- Answer ONLY using the context provided above.
- If the context doesn't contain enough information, say so clearly — do not guess.
- Structure your answer to be visually presentable and highly readable.
- Use Markdown formatting: **bold** key terms, and use \`inline code\` for file names, routes, variables, or feature names.
- Break your answer down using bullet points or numbered lists where appropriate.
- Use short, concise paragraphs. Avoid giant walls of text.
- Reference specific features/routes/services by name when relevant.
`.trim();

    const answer = await this.aiProvider.generate(prompt);

    return {
      answer,
      sources: documents.map((d) => ({ type: d.type, feature: d.feature })),
    };
  }
}