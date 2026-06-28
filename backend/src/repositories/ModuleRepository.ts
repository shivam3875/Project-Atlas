import { Types } from "mongoose";
import ModuleModel, { IModule } from "../models/Module";

export class ModuleRepository {
  static async saveAll(
    projectId: string | Types.ObjectId,
    modules: { name: string; displayName: string; files: string[] }[]
  ): Promise<void> {
    if (modules.length === 0) return;

    await ModuleModel.deleteMany({ projectId });

    const docs = modules.map((m) => ({ projectId, ...m }));
    await ModuleModel.insertMany(docs);
  }

  static async findByProject(
    projectId: string | Types.ObjectId
  ): Promise<IModule[]> {
    return ModuleModel.find({ projectId });
  }

  static async findByName(
    projectId: string | Types.ObjectId,
    name: string
  ): Promise<IModule | null> {
    return ModuleModel.findOne({ projectId, name });
  }
}