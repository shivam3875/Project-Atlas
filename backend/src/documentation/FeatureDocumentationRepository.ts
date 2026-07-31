import { Types } from "mongoose";
import FeatureDocumentationModel from "../models/FeatureDocumentation";
import type { FeatureDocumentation } from "./models/FeatureDocumentation";

export class FeatureDocumentationRepository {
  static async save(doc: FeatureDocumentation): Promise<void> {
    await FeatureDocumentationModel.findOneAndUpdate(
      { projectId: doc.projectId, featureId: doc.featureId },
      doc,
      { upsert: true }
    );
  }

  static async findByFeature(
    projectId: string,
    featureId: string
  ): Promise<FeatureDocumentation | null> {
    return FeatureDocumentationModel.findOne({ projectId, featureId });
  }

  static async findByProject(
    projectId: string | Types.ObjectId
  ): Promise<FeatureDocumentation[]> {
    return FeatureDocumentationModel.find({ projectId });
  }
}