import { SearchRepository } from "../search/SearchRepository";
import { VectorStore } from "./VectorStore";

export interface RetrievedDocument {
  docId: string;
  type: string;
  feature: string | null;
  content: string;
  score: number;
  source: "semantic" | "vector" | "both";
}

export class RetrievalEngine {
  static async retrieve(
    projectId: string,
    question: string,
    limit: number = 6
  ): Promise<RetrievedDocument[]> {
    // Step 1: keyword/semantic-index search (fast, exact-ish matches)
    const semanticResults = await SearchRepository.search(projectId, question);

    // Step 2: vector similarity search (catches paraphrased/conceptual matches)
    const vectorResults = await VectorStore.search(projectId, question, limit);

    // Step 3: merge — index by docId, track which source(s) found each doc
    const merged = new Map<string, RetrievedDocument>();

    for (const result of semanticResults) {
      merged.set(result.entityId, {
        docId: result.entityId,
        type: result.entityType,
        feature: result.featureId,
        content: result.title, // semantic index entries are lightweight — title only
        score: 0.6, // fixed baseline score for keyword matches
        source: "semantic",
      });
    }

    for (const result of vectorResults) {
      const existing = merged.get(result.docId);
      if (existing) {
        // Found by both — boost confidence, use the richer vector content
        existing.content = result.content;
        existing.score = Math.max(existing.score, result.score) + 0.2;
        existing.source = "both";
      } else {
        merged.set(result.docId, {
          docId: result.docId,
          type: result.type,
          feature: result.feature,
          content: result.content,
          score: result.score,
          source: "vector",
        });
      }
    }

    // Step 4: rank by score, descending
    const ranked = Array.from(merged.values()).sort((a, b) => b.score - a.score);

    // Step 5: return top N
    return ranked.slice(0, limit);
  }
}