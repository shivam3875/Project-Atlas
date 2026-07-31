import { KnowledgeRepository } from "../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";
import type { ProjectKnowledge } from "../Knowledge/models";

// Single cache per projectId — prevents repeated Mongo reads within one request
const cache = new Map<string, { knowledge: ProjectKnowledge; timestamp: number }>();
const CACHE_TTL_MS = 60_000; // 1 minute

export class KnowledgeQueryEngine {
  private projectId: string;
  private knowledge!: ProjectKnowledge;

  private constructor(projectId: string) {
    this.projectId = projectId;
  }

  static async for(projectId: string): Promise<KnowledgeQueryEngine> {
    const engine = new KnowledgeQueryEngine(projectId);
    await engine.load();
    return engine;
  }

  private async load(): Promise<void> {
    const cached = cache.get(this.projectId);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      this.knowledge = cached.knowledge;
      return;
    }

    const knowledge = await KnowledgeRepository.loadKnowledge(this.projectId);
    if (!knowledge) throw new Error("No knowledge model found");

    this.knowledge = knowledge;
    cache.set(this.projectId, { knowledge, timestamp: Date.now() });
  }

  // ── Entity lookups ────────────────────────────────────────────────

  getFileById(id: string) {
    return this.knowledge.files.find((f) => f.id === id) ?? null;
  }

  getClassById(id: string) {
    return this.knowledge.classes.find((c) => c.id === id) ?? null;
  }

  getFunctionById(id: string) {
    return this.knowledge.functions.find((f) => f.id === id) ?? null;
  }

  getRouteById(id: string) {
    return this.knowledge.routes.find((r) => r.id === id) ?? null;
  }

  getServiceById(id: string) {
    return this.knowledge.services.find((s) => s.id === id) ?? null;
  }

  getRepositoryById(id: string) {
    return this.knowledge.repositories.find((r) => r.id === id) ?? null;
  }

  getComponentById(id: string) {
    return this.knowledge.components.find((c) => c.id === id) ?? null;
  }

  getCollectionById(id: string) {
    return this.knowledge.collections.find((c) => c.id === id) ?? null;
  }

  // ── Relationship queries ──────────────────────────────────────────

  getOutgoing(entityId: string) {
    return this.knowledge.relationships.filter((r) => r.sourceId === entityId);
  }

  getIncoming(entityId: string) {
    return this.knowledge.relationships.filter((r) => r.targetId === entityId);
  }

  getNeighbors(entityId: string) {
    const out = this.getOutgoing(entityId).map((r) => r.targetId);
    const inc = this.getIncoming(entityId).map((r) => r.sourceId);
    return [...new Set([...out, ...inc])];
  }

  // ── File-scoped queries ───────────────────────────────────────────

  getRoutesInFile(filePath: string) {
    return this.knowledge.routes.filter((r) => r.filePath === filePath);
  }

  getFunctionsInFile(filePath: string) {
    return this.knowledge.functions.filter((f) => f.filePath === filePath);
  }

  getServicesInFile(filePath: string) {
    return this.knowledge.services.filter((s) => s.filePath === filePath);
  }

  getRepositoriesInFile(filePath: string) {
    return this.knowledge.repositories.filter((r) => r.filePath === filePath);
  }

  getComponentsInFile(filePath: string) {
    return this.knowledge.components.filter((c) => c.filePath === filePath);
  }

  // ── Feature-scoped queries ────────────────────────────────────────

  async getFeatures() {
    return FeatureGraphRepository.listFeatures(this.projectId);
  }

  async getFeatureById(featureId: string) {
    const features = await this.getFeatures();
    return features.find((f) => f.featureId === featureId) ?? null;
  }

  async getFeaturesContaining(entityId: string) {
    const features = await this.getFeatures();
    return features.filter((f) => {
      const all = [
        ...f.routes, ...f.controllers, ...f.services,
        ...f.repositories, ...f.components, ...f.middleware,
        ...f.collections, ...f.externalApis,
      ];
      return all.includes(entityId);
    });
  }

  // ── BFS traversal ─────────────────────────────────────────────────

  bfs(startId: string, direction: "downstream" | "upstream" | "both", maxDepth = 4): Set<string> {
    const visited = new Set<string>();
    const queue: { id: string; depth: number }[] = [{ id: startId, depth: 0 }];

    while (queue.length > 0) {
      const { id, depth } = queue.shift()!;
      if (visited.has(id) || depth > maxDepth) continue;
      visited.add(id);

      const neighbors: string[] = [];
      if (direction === "downstream" || direction === "both") {
        neighbors.push(...this.getIncoming(id).map((r) => r.sourceId));
      }
      if (direction === "upstream" || direction === "both") {
        neighbors.push(...this.getOutgoing(id).map((r) => r.targetId));
      }

      for (const n of neighbors) {
        if (!visited.has(n)) queue.push({ id: n, depth: depth + 1 });
      }
    }

    visited.delete(startId);
    return visited;
  }

  // Expose raw knowledge for engines that need full access
  getRawKnowledge(): ProjectKnowledge {
    return this.knowledge;
  }
}