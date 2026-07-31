import { Types } from "mongoose";
import SearchEntityModel, { ISearchEntity } from "../models/SearchEntity";
import type { SearchEntity } from "./models/SearchEntity";

export class SearchRepository {
  static async saveAll(
    projectId: string | Types.ObjectId,
    entities: SearchEntity[]
  ): Promise<void> {
    await SearchEntityModel.deleteMany({ projectId });
    if (entities.length === 0) return;

    const docs = entities.map((e) => ({ projectId, ...e, entityId: e.id }));
    await SearchEntityModel.insertMany(docs);
  }

  static async search(
    projectId: string,
    query: string
  ): Promise<ISearchEntity[]> {
    const normalizedQuery = query.toLowerCase().trim();

    return SearchEntityModel.find({
      projectId,
      $or: [
        { keywords: normalizedQuery },
        { keywords: { $regex: normalizedQuery, $options: "i" } },
        { title: { $regex: normalizedQuery, $options: "i" } },
      ],
    }).limit(50);
  }
}