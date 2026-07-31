export interface OnboardingSection {
  title: string;
  content: string;
}

export interface OnboardingGuide {
  projectId: string;

  projectOverview: string;
  folderStructure: OnboardingSection[]; // one entry per top-level folder
  architectureSummary: string;
  featureWalkthroughs: { featureName: string; howItWorks: string }[];
  howToAddFeature: string;
  howToAddEndpoint: string;
  developmentWorkflow: string;
  codingStandards: string[];

  markdown: string;
  generatedAt: Date;
}