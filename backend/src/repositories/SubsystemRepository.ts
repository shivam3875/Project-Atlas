import { Types } from "mongoose";
import SubsystemModel, { ISubsystem } from "../models/Subsystem";

export class SubsystemRepository {
  static async saveAll(
    projectId: string | Types.ObjectId,
    subsystems: {
      name: string;
      displayName: string;
      parentFolder: string;
      files: string[];
    }[]
  ): Promise<void> {
    if (subsystems.length === 0) return;
    await SubsystemModel.deleteMany({ projectId });
    const docs = subsystems.map((s) => ({ projectId, ...s }));
    await SubsystemModel.insertMany(docs);
  }

  static async findByProject(
    projectId: string | Types.ObjectId
  ): Promise<ISubsystem[]> {
    return SubsystemModel.find({ projectId });
  }

  static async findByName(
    projectId: string | Types.ObjectId,
    name: string
  ): Promise<ISubsystem | null> {
    return SubsystemModel.findOne({ projectId, name });
  }
}