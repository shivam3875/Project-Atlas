import { Types } from "mongoose";
import FeatureModel from "../models/Feature";
import FeatureEntityModel from "../models/FeatureEntity";
import FeatureRelationModel from "../models/FeatureRelation";
import type { FeatureGraph } from "../features/models";

export class FeatureGraphRepository {
  static async save(graph: FeatureGraph): Promise<void> {
    const { projectId } = graph;
    await this.delete(projectId);

    const featureDocs = graph.features.map((f) => ({
      projectId,
      featureId: f.id,
      name: f.name,
      confidence: f.confidence,
      routes: f.routes,
      controllers: f.controllers,
      services: f.services,
      repositories: f.repositories,
      components: f.components,
      middleware: f.middleware,
      collections: f.collections,
      externalApis: f.externalApis,
    }));
    if (featureDocs.length > 0) await FeatureModel.insertMany(featureDocs);

    const memberDocs = graph.members.map((m) => ({
      projectId,
      featureId: m.featureId,
      entityId: m.entityId,
      entityType: m.entityType,
      reason: m.reason,
      weight: m.weight,
    }));
    if (memberDocs.length > 0) await FeatureEntityModel.insertMany(memberDocs);

    const relationDocs = graph.relations.map((r) => ({
      projectId,
      sourceFeature: r.sourceFeature,
      targetFeature: r.targetFeature,
      relation: r.relation,
      confidence: r.confidence,
      evidence: r.evidence,
    }));
    if (relationDocs.length > 0) await FeatureRelationModel.insertMany(relationDocs);
  }

  static async delete(projectId: string | Types.ObjectId): Promise<void> {
    await FeatureModel.deleteMany({ projectId });
    await FeatureEntityModel.deleteMany({ projectId });
    await FeatureRelationModel.deleteMany({ projectId });
  }

  // ── Query helpers — Final Checkpoint questions ───────────────────────

  static async listFeatures(projectId: string) {
    return FeatureModel.find({ projectId });
  }

  static async getFeatureRoutes(projectId: string, featureId: string) {
    const feature = await FeatureModel.findOne({ projectId, featureId });
    return feature?.routes ?? [];
  }

  static async getFeatureServices(projectId: string, featureId: string) {
    const feature = await FeatureModel.findOne({ projectId, featureId });
    return feature?.services ?? [];
  }

  static async getFeatureComponents(projectId: string, featureId: string) {
    const feature = await FeatureModel.findOne({ projectId, featureId });
    return feature?.components ?? [];
  }

  static async getFeatureCollections(projectId: string, featureId: string) {
    const feature = await FeatureModel.findOne({ projectId, featureId });
    return feature?.collections ?? [];
  }

  static async getFeatureMiddleware(projectId: string, featureId: string) {
    const feature = await FeatureModel.findOne({ projectId, featureId });
    return feature?.middleware ?? [];
  }

  static async getFeatureRelations(projectId: string) {
    return FeatureRelationModel.find({ projectId });
  }

  static async findFeaturesByExternalApi(projectId: string, apiName: string) {
    return FeatureModel.find({ projectId, externalApis: apiName });
  }
}