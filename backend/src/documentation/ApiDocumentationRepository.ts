import { Types } from "mongoose";
import ApiDocumentationModel from "../models/ApiDocumentation";
import type { ApiDocumentation } from "./models/ApiDocumentation";

export class ApiDocumentationRepository {
  static async save(doc: ApiDocumentation): Promise<void> {
    await ApiDocumentationModel.findOneAndUpdate(
      { projectId: doc.projectId, routeId: doc.routeId },
      doc,
      { upsert: true }
    );
  }

  static async findByRoute(
    projectId: string,
    routeId: string
  ): Promise<ApiDocumentation | null> {
    return ApiDocumentationModel.findOne({ projectId, routeId });
  }

  static async findByProject(
    projectId: string | Types.ObjectId
  ): Promise<ApiDocumentation[]> {
    return ApiDocumentationModel.find({ projectId });
  }

  static async findByFeature(
    projectId: string,
    featureId: string
  ): Promise<ApiDocumentation[]> {
    return ApiDocumentationModel.find({ projectId, featureId });
  }
}