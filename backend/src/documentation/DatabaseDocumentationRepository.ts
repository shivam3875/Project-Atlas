import { Types } from "mongoose";
import DatabaseDocumentationModel from "../models/DatabaseDocumentation";
import type { DatabaseDocumentation } from "./models/DatabaseDocumentation";

export class DatabaseDocumentationRepository {
  static async save(doc: DatabaseDocumentation): Promise<void> {
    await DatabaseDocumentationModel.findOneAndUpdate(
      { projectId: doc.projectId, collectionId: doc.collectionId },
      doc,
      { upsert: true }
    );
  }

  static async findByCollection(
    projectId: string,
    collectionId: string
  ): Promise<DatabaseDocumentation | null> {
    return DatabaseDocumentationModel.findOne({ projectId, collectionId });
  }

  static async findByProject(
    projectId: string | Types.ObjectId
  ): Promise<DatabaseDocumentation[]> {
    return DatabaseDocumentationModel.find({ projectId });
  }
}