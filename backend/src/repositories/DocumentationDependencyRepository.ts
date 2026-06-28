import { Types } from "mongoose";
import DocDependencyModel, {
  IDocumentationDependency,
} from "../models/DocumentationDependency";
import type { DocumentationType } from "../types/documentation";

export class DocumentationDependencyRepository {
  static async save(
    projectId: string | Types.ObjectId,
    type: DocumentationType,
    referenceId: string,
    dependsOn: string[]
  ): Promise<void> {
    await DocDependencyModel.findOneAndUpdate(
      { projectId, type, referenceId },
      { projectId, type, referenceId, dependsOn },
      { upsert: true }
    );
  }

  static async findDependents(
    projectId: string | Types.ObjectId,
    referenceId: string
  ): Promise<IDocumentationDependency[]> {
    // Find all docs that depend on this referenceId
    return DocDependencyModel.find({
      projectId,
      dependsOn: referenceId,
    });
  }

  static async findByReference(
    projectId: string | Types.ObjectId,
    type: DocumentationType,
    referenceId: string
  ): Promise<IDocumentationDependency | null> {
    return DocDependencyModel.findOne({ projectId, type, referenceId });
  }
}