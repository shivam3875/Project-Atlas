import { createAIProvider } from "../providers/ai/AIProviderFactory";

// Embedding generation is a distinct concern from text generation —
// wrapping it here keeps the vector store decoupled from which embedding
// model/provider is used (OpenAI embeddings, Cohere, local models, etc.)
export class EmbeddingService {
  static async embed(text: string): Promise<number[]> {
    // NOTE: requires an embeddings-capable provider. If using OpenAI:
    const response = await fetch("https://openrouter.ai/api/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: "nvidia/llama-nemotron-embed-vl-1b-v2:free",
        input: text,
      }),
    });

    const data = await response.json();
    if (!data.data?.[0]?.embedding) {
      throw new Error("Failed to generate embedding");
    }

    return data.data[0].embedding;
  }
}