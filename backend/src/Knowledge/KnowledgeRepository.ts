import { Types } from "mongoose";
import KnowledgeEntityModel, { IKnowledgeEntity } from "../models/KnowledgeEntity";
import KnowledgeRelationshipModel from "../models/KnowledgeRelationship";
import type { ProjectKnowledge } from "./models/ProjectKnowledge";
import type { EntityType } from "./models/KnowledgeEntity";
import type { RelationshipType } from "./models/Relationship";

export class KnowledgeRepository {
  // Flattens ProjectKnowledge into normalized entity + relationship documents
  static async saveKnowledge(knowledge: ProjectKnowledge): Promise<void> {
    const { projectId } = knowledge;

    // Wipe previous knowledge for this project — full regeneration
    await this.deleteKnowledge(projectId);

    const entityDocs: any[] = [];

    const pushEntities = (type: EntityType, items: { id: string }[]) => {
      for (const item of items) {
        entityDocs.push({
          projectId,
          entityType: type,
          entityId: item.id,
          data: item,
        });
      }
    };

    pushEntities("file", knowledge.files);
    pushEntities("class", knowledge.classes);
    pushEntities("function", knowledge.functions);
    pushEntities("route", knowledge.routes);
    pushEntities("component", knowledge.components);
    pushEntities("service", knowledge.services);
    pushEntities("repository", knowledge.repositories);
    pushEntities("middleware", knowledge.middleware);
    pushEntities("collection", knowledge.collections);
    pushEntities("externalApi", knowledge.externalApis);

    if (entityDocs.length > 0) {
      await KnowledgeEntityModel.insertMany(entityDocs);
    }

    const relationshipDocs = knowledge.relationships.map((r) => ({
      projectId,
      sourceId: r.sourceId,
      targetId: r.targetId,
      relationshipType: r.relationshipType,
    }));

    if (relationshipDocs.length > 0) {
      await KnowledgeRelationshipModel.insertMany(relationshipDocs);
    }
  }

  // Reassembles ProjectKnowledge by reading normalized entities back
  static async loadKnowledge(projectId: string): Promise<ProjectKnowledge | null> {
    const entities = await KnowledgeEntityModel.find({ projectId });
    if (entities.length === 0) return null;

    const relationships = await KnowledgeRelationshipModel.find({ projectId });

    const byType = (type: EntityType) =>
      entities.filter((e) => e.entityType === type).map((e) => e.data);

    return {
      projectId,
      generatedAt: new Date(),
      files: byType("file") as any,
      classes: byType("class") as any,
      functions: byType("function") as any,
      routes: byType("route") as any,
      components: byType("component") as any,
      services: byType("service") as any,
      repositories: byType("repository") as any,
      middleware: byType("middleware") as any,
      collections: byType("collection") as any,
      externalApis: byType("externalApi") as any,
      relationships: relationships.map((r) => ({
        id: `${r.sourceId}->${r.relationshipType}->${r.targetId}`,
        sourceId: r.sourceId,
        targetId: r.targetId,
        relationshipType: r.relationshipType as RelationshipType,
      })),
    };
  }

  static async updateKnowledge(knowledge: ProjectKnowledge): Promise<void> {
    // Full regeneration is simpler and safer than partial updates
    // given how interconnected entities/relationships are
    await this.saveKnowledge(knowledge);
  }

  static async deleteKnowledge(
    projectId: string | Types.ObjectId
  ): Promise<void> {
    await KnowledgeEntityModel.deleteMany({ projectId });
    await KnowledgeRelationshipModel.deleteMany({ projectId });
  }

  // ── Query helpers — answer questions without AI ──────────────────────

  static async findEntitiesByType(
    projectId: string,
    type: EntityType
  ): Promise<IKnowledgeEntity[]> {
    return KnowledgeEntityModel.find({ projectId, entityType: type });
  }

  static async findEntityById(
    projectId: string,
    entityId: string
  ): Promise<IKnowledgeEntity | null> {
    return KnowledgeEntityModel.findOne({ projectId, entityId });
  }

  // Find everything that points TO this entity (incoming relationships)
  static async findIncomingRelationships(
    projectId: string,
    targetId: string,
    relationshipType?: RelationshipType
  ) {
    const query: any = { projectId, targetId };
    if (relationshipType) query.relationshipType = relationshipType;
    return KnowledgeRelationshipModel.find(query);
  }

  // Find everything this entity points TO (outgoing relationships)
  static async findOutgoingRelationships(
    projectId: string,
    sourceId: string,
    relationshipType?: RelationshipType
  ) {
    const query: any = { projectId, sourceId };
    if (relationshipType) query.relationshipType = relationshipType;
    return KnowledgeRelationshipModel.find(query);
  }
}









// // "List all services."
// await KnowledgeRepository.findEntitiesByType(projectId, "service");

// // "List all routes."
// await KnowledgeRepository.findEntitiesByType(projectId, "route");

// // "Which controllers call UserService?"
// // → find USES relationships where target is UserService's entity id
// await KnowledgeRepository.findIncomingRelationships(
//   projectId, "src/services/UserService.ts::UserService", "USES"
// );

// // "Which middleware protects /login?"
// // → find USES_MIDDLEWARE relationships where source is the /login route id
// await KnowledgeRepository.findOutgoingRelationships(
//   projectId, "POST:/login", "USES_MIDDLEWARE"
// );

// // "Which collection does OrderService use?"
// await KnowledgeRepository.findOutgoingRelationships(
//   projectId, "<OrderService entityId>", "QUERIES"
// );

// // "Which external APIs are used?"
// await KnowledgeRepository.findEntitiesByType(projectId, "externalApi");