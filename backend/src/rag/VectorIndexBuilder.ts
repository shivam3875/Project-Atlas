import { FeatureDocumentationRepository } from "../documentation/FeatureDocumentationRepository";
import { ApiDocumentationRepository } from "../documentation/ApiDocumentationRepository";
import { DatabaseDocumentationRepository } from "../documentation/DatabaseDocumentationRepository";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import { VectorStore } from "./VectorStore";
import type { VectorDocument } from "./models/VectorDocument";

export class VectorIndexBuilder {
  static async build(projectId: string): Promise<void> {
    const docs: VectorDocument[] = [];

    // Feature docs — embed structured summary + overview + responsibilities,
    // NOT raw markdown with mermaid syntax / headers that add embedding noise
    const featureDocs = await FeatureDocumentationRepository.findByProject(projectId);
    for (const fd of featureDocs) {
      const content = [
        fd.title,
        fd.summary,
        fd.overview,
        fd.responsibilities.join(". "),
        fd.internalFlow.map((f) => `${f.title}: ${f.content}`).join(" "),
      ].join("\n");

      docs.push({
        id: `${projectId}:feature:${fd.featureId}`,
        type: "feature",
        feature: fd.title,
        content,
        metadata: { featureId: fd.featureId },
      });
    }

    // Architecture doc — single document
    const archDoc = await DocumentationRepository.findByReference(
      projectId, "repository", "repository:architecture"
    );
    if (archDoc) {
      docs.push({
        id: `${projectId}:architecture`,
        type: "architecture",
        feature: null,
        content: archDoc.markdown,
        metadata: {},
      });
    }

    // API docs — embed purpose + business rules, not full markdown
    const apiDocs = await ApiDocumentationRepository.findByProject(projectId);
    for (const ad of apiDocs) {
      const content = [
        `${ad.method} ${ad.path}`,
        ad.purpose,
        ad.businessRules.join(". "),
      ].join("\n");

      docs.push({
        id: `${projectId}:api:${ad.routeId}`,
        type: "api",
        feature: ad.featureId ?? null,
        content,
        metadata: { method: ad.method, path: ad.path },
      });
    }

    // Database docs
    const dbDocs = await DatabaseDocumentationRepository.findByProject(projectId);
    for (const dd of dbDocs) {
      const content = [
        dd.collectionName,
        dd.purpose,
        dd.businessRole,
      ].join("\n");

      docs.push({
        id: `${projectId}:database:${dd.collectionId}`,
        type: "database",
        feature: dd.featureId ?? null,
        content,
        metadata: { collectionName: dd.collectionName },
      });
    }

    await VectorStore.deleteByProject(projectId);
    await VectorStore.upsert(projectId, docs);
  }
}