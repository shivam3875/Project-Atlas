import { Types } from "mongoose";
import GenerationJobModel, { IGenerationJobDoc } from "../models/GenerationJob";
import type { JobStatus, GenerationProgress } from "../types/generationJob";

export class GenerationJobRepository {
  static async create(
    projectId: string | Types.ObjectId
  ): Promise<IGenerationJobDoc> {
    return GenerationJobModel.create({ projectId });
  }

  static async updateStatus(
    jobId: string,
    status: JobStatus,
    error?: string
  ): Promise<void> {
    const update: any = { status };
    if (status === "RUNNING") update.startedAt = new Date();
    if (status === "COMPLETED" || status === "FAILED") {
      update.completedAt = new Date();
    }
    if (error) update.error = error;
    await GenerationJobModel.findByIdAndUpdate(jobId, update);
  }

  static async updateProgress(
    jobId: string,
    progress: Partial<GenerationProgress>
  ): Promise<void> {
    const update: any = {};
    if (progress.functions) update["progress.functions"] = progress.functions;
    if (progress.files) update["progress.files"] = progress.files;
    if (progress.subsystems) update["progress.subsystems"] = progress.subsystems;
    if (progress.modules) update["progress.modules"] = progress.modules;
    if (progress.repository) update["progress.repository"] = progress.repository;
    await GenerationJobModel.findByIdAndUpdate(jobId, { $set: update });
  }

  static async findById(jobId: string): Promise<IGenerationJobDoc | null> {
    return GenerationJobModel.findById(jobId);
  }

  static async findLatestByProject(
    projectId: string | Types.ObjectId
  ): Promise<IGenerationJobDoc | null> {
    return GenerationJobModel.findOne({ projectId }).sort({ createdAt: -1 });
  }
}