import { QdrantClient } from "@qdrant/js-client-rest";
import { EmbeddingService } from "./EmbeddingService";
import type { VectorDocument } from "./models/VectorDocument";

const COLLECTION_NAME = "code_intelligence_docs";
const VECTOR_SIZE = 2048; // text-embedding-3-small dimension

export class VectorStore {
  private static client = new QdrantClient({
    url: process.env.QDRANT_URL || "http://localhost:6333",
  });

  static async ensureCollection(): Promise<void> {
    const collections = await this.client.getCollections();
    const exists = collections.collections.some(
      (c) => c.name === COLLECTION_NAME
    );

    if (!exists) {
      await this.client.createCollection(COLLECTION_NAME, {
        vectors: { size: VECTOR_SIZE, distance: "Cosine" },
      });
    }
  }

  static async upsert(projectId: string, docs: VectorDocument[]): Promise<void> {
    await this.ensureCollection();

    const points = [];
    for (const doc of docs) {
      const vector = await EmbeddingService.embed(doc.content);
      points.push({
        id: this.hashId(doc.id), // Qdrant requires numeric or UUID ids
        vector,
        payload: {
          projectId,
          docId: doc.id,
          type: doc.type,
          feature: doc.feature,
          content: doc.content,
          metadata: doc.metadata,
        },
      });
    }

    if (points.length > 0) {
      await this.client.upsert(COLLECTION_NAME, { points });
    }
  }

  static async search(
    projectId: string,
    queryText: string,
    limit: number = 5
  ): Promise<{ docId: string; type: string; feature: string | null; content: string; score: number }[]> {
    await this.ensureCollection();

    const queryVector = await EmbeddingService.embed(queryText);

    const results = await this.client.search(COLLECTION_NAME, {
      vector: queryVector,
      limit,
      filter: {
        must: [{ key: "projectId", match: { value: projectId } }],
      },
    });

    return results.map((r) => ({
      docId: r.payload?.docId as string,
      type: r.payload?.type as string,
      feature: r.payload?.feature as string | null,
      content: r.payload?.content as string,
      score: r.score,
    }));
  }

  static async deleteByProject(projectId: string): Promise<void> {
    await this.ensureCollection();
    await this.client.delete(COLLECTION_NAME, {
      filter: { must: [{ key: "projectId", match: { value: projectId } }] },
    });
  }

  // Qdrant point IDs must be unsigned int or UUID — hash string ids deterministically
  private static hashId(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }
}