import { Types } from "mongoose";
import DocumentationSnapshotModel, {
  IDocumentationSnapshot,
} from "../models/DocumentationSnapshot";

export interface SnapshotInput {
  projectId: Types.ObjectId;
  commitHash: string;
  branch: string;
  generatedAt: Date;
  documentationVersion: number;
  knowledgeGraphVersion: number;
  featureCount: number;
  routeCount: number;
  collectionCount: number;
  serviceCount: number;
  featureIds: string[];
  routeIds: string[];
  collectionIds: string[];
  serviceIds: string[];
}

export class SnapshotRepository {
  static async save(snapshot: SnapshotInput): Promise<IDocumentationSnapshot> {
    return DocumentationSnapshotModel.findOneAndUpdate(
      { projectId: snapshot.projectId, commitHash: snapshot.commitHash },
      snapshot,
      { upsert: true, new: true }
    ) as Promise<IDocumentationSnapshot>;
  }

  static async getLatest(
    projectId: string | Types.ObjectId
  ): Promise<IDocumentationSnapshot | null> {
    return DocumentationSnapshotModel.findOne({ projectId }).sort({
      documentationVersion: -1,
    });
  }

  static async getByCommit(
    projectId: string | Types.ObjectId,
    commitHash: string
  ): Promise<IDocumentationSnapshot | null> {
    return DocumentationSnapshotModel.findOne({ projectId, commitHash });
  }

  static async listByProject(
    projectId: string | Types.ObjectId,
    limit = 20
  ): Promise<IDocumentationSnapshot[]> {
    return DocumentationSnapshotModel.find({ projectId })
      .sort({ documentationVersion: -1 })
      .limit(limit);
  }

  static async getNextVersion(
    projectId: string | Types.ObjectId
  ): Promise<number> {
    const latest = await this.getLatest(projectId);
    return (latest?.documentationVersion ?? 0) + 1;
  }
}