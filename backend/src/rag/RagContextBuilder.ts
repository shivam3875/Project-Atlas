import type { RetrievedDocument } from "./RetrievalEngine";

const MAX_CONTEXT_CHARS = 6000; // keeps prompt comfortably within token budget

export class RagContextBuilder {
  static build(documents: RetrievedDocument[]): string {
    const parts: string[] = [];
    let totalChars = 0;

    for (const doc of documents) {
      const block = `[${doc.type.toUpperCase()}${doc.feature ? ` — ${doc.feature}` : ""}]\n${doc.content}\n`;

      if (totalChars + block.length > MAX_CONTEXT_CHARS) break; // stop before exceeding budget

      parts.push(block);
      totalChars += block.length;
    }

    return parts.join("\n---\n");
  }
}