import { Types } from "mongoose";
import DependencyEdgeModel, { IDependencyEdge } from "../models/DependencyEdge";
import type { DependencyEdge } from "../types/graph";

export class DependencyEdgeRepository {
  static async bulkInsert(
    projectId: string | Types.ObjectId,
    edges: DependencyEdge[]
  ): Promise<void> {
    if (edges.length === 0) return;

    const docs = edges.map((edge) => ({
      projectId,
      source: edge.source,
      target: edge.target,
    }));

    await DependencyEdgeModel.insertMany(docs);
  }

  static async findByProject(projectId: string | Types.ObjectId): Promise<IDependencyEdge[]> {
    return DependencyEdgeModel.find({ projectId });
  }

  static async deleteProjectEdges(projectId: string | Types.ObjectId): Promise<void> {
    await DependencyEdgeModel.deleteMany({ projectId });
  }
}