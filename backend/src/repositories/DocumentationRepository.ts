import { Types , AnyBulkWriteOperation } from "mongoose";
import DocumentationModel, { IDocumentationDoc, DocumentationStatus } from "../models/Documentation";
import type { DocumentationType } from "../types/documentation";

export class DocumentationRepository {
  static async save(
    projectId: string | Types.ObjectId,
    type: DocumentationType,
    referenceId: string,
    markdown: string,
    status: DocumentationStatus = "COMPLETED",
  ): Promise<IDocumentationDoc> {
    return DocumentationModel.findOneAndUpdate(
      { projectId, type, referenceId },
      { projectId, type, referenceId, markdown, status, generatedAt: new Date() },
      { upsert: true, new: true }
    ) as Promise<IDocumentationDoc>;
  }

  static async updateStatus(
    projectId: string | Types.ObjectId,
    type: DocumentationType,
    referenceId: string,
    status: DocumentationStatus
  ): Promise<void> {
    await DocumentationModel.findOneAndUpdate(
      { projectId, type, referenceId },
      { status },
      { upsert: true }
    );
  }

  static async bulkSave(
    projectId: string | Types.ObjectId,
    docs: { type: DocumentationType; referenceId: string; markdown: string; status?: DocumentationStatus; }[]
  ): Promise<void> {
    if (docs.length === 0) return;

      const projectObjectId =
    typeof projectId === "string" ? new Types.ObjectId(projectId) : projectId;

    const ops : AnyBulkWriteOperation<IDocumentationDoc>[] = docs.map((doc) => ({
      updateOne: {
        filter: { projectId, type: doc.type, referenceId: doc.referenceId },
        update: {
          $set: {
            projectId,
            type: doc.type,
            referenceId: doc.referenceId,
            markdown: doc.markdown,
            status: doc.status ?? "COMPLETED",
            generatedAt: new Date(),
          },
        } as any,
        upsert: true,
      },
    }));

    await DocumentationModel.bulkWrite(ops);
  }

  static async findByProject(
    projectId: string | Types.ObjectId,
    type?: DocumentationType
  ): Promise<IDocumentationDoc[]> {
    const query = type ? { projectId, type } : { projectId };
    return DocumentationModel.find(query);
  }

  static async findOne(
    projectId: string | Types.ObjectId,
    type: DocumentationType,
    referenceId: string
  ): Promise<IDocumentationDoc | null> {
    return DocumentationModel.findOne({ projectId, type, referenceId });
  }

  static async findByReference(
    projectId: string | Types.ObjectId,
    type: DocumentationType,
    referenceId: string
  ): Promise<IDocumentationDoc | null> {
    return DocumentationModel.findOne({ projectId, type, referenceId });
  }

  static async deleteByProject(projectId: string | Types.ObjectId): Promise<void> {
    await DocumentationModel.deleteMany({ projectId });
  }
}