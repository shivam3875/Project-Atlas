import { Types } from "mongoose";
import OnboardingGuideModel from "../models/OnboardingGuide";
import type { OnboardingGuide } from "./models/OnboardingGuide";

export class OnboardingGuideRepository {
  static async save(guide: OnboardingGuide): Promise<void> {
    await OnboardingGuideModel.findOneAndUpdate(
      { projectId: guide.projectId },
      guide,
      { upsert: true }
    );
  }

  static async findByProject(
    projectId: string | Types.ObjectId
  ): Promise<OnboardingGuide | null> {
    return OnboardingGuideModel.findOne({ projectId });
  }
}