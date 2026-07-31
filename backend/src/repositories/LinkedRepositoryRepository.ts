import LinkedRepositoryModel, { ILinkedRepository } from "../models/LinkedRepository";

export class LinkedRepositoryRepository {
  static async save(data: Partial<ILinkedRepository>): Promise<ILinkedRepository> {
    return LinkedRepositoryModel.findOneAndUpdate(
      { projectId: data.projectId },
      data,
      { upsert: true, new: true }
    ) as Promise<ILinkedRepository>;
  }

  static async findByRepoUrl(repoUrl: string): Promise<ILinkedRepository | null> {
    return LinkedRepositoryModel.findOne({
      repoUrl: {
        $in: [
          repoUrl,
          repoUrl.replace(".git", ""),
          repoUrl + ".git",
        ],
      },
    });
  }

  static async findByProject(projectId: string): Promise<ILinkedRepository | null> {
    return LinkedRepositoryModel.findOne({ projectId });
  }
}