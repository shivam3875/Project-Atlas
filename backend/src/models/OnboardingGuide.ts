import { Schema, model, Document, Types } from "mongoose";

export interface IOnboardingGuide extends Document {
  projectId: Types.ObjectId;
  projectOverview: string;
  folderStructure: { title: string; content: string }[];
  architectureSummary: string;
  featureWalkthroughs: { featureName: string; howItWorks: string }[];
  howToAddFeature: string;
  howToAddEndpoint: string;
  developmentWorkflow: string;
  codingStandards: string[];
  markdown: string;
  generatedAt: Date;
}

const OnboardingGuideSchema = new Schema<IOnboardingGuide>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  projectOverview: { type: String, default: "" },
  folderStructure: { type: Schema.Types.Mixed, default: [] },
  architectureSummary: { type: String, default: "" },
  featureWalkthroughs: { type: Schema.Types.Mixed, default: [] },
  howToAddFeature: { type: String, default: "" },
  howToAddEndpoint: { type: String, default: "" },
  developmentWorkflow: { type: String, default: "" },
  codingStandards: { type: [String], default: [] },
  markdown: { type: String, default: "" },
  generatedAt: { type: Date, default: Date.now },
});

OnboardingGuideSchema.index({ projectId: 1 }, { unique: true });

export default model<IOnboardingGuide>("OnboardingGuide", OnboardingGuideSchema);