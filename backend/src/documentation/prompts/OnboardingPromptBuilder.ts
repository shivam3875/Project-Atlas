import type { OnboardingMechanicalContext } from "../context/OnboardingContextBuilder";

export const buildOnboardingPrompt = (
  context: OnboardingMechanicalContext
): string => `
You are a senior engineer writing an onboarding guide for a new developer joining this project.

PROJECT: ${context.projectName}

TECHNOLOGIES:
${context.technologies.map((t) => `- ${t}`).join("\n")}

FOLDER STRUCTURE:
${context.topLevelFolders.map((f) => `- ${f.name}/ (${f.fileCount} files)`).join("\n")}

ARCHITECTURE SUMMARY (already documented elsewhere — reference it, don't repeat verbatim):
${context.architectureOverview}

DETECTED FEATURES:
${context.featureSummaries
  .map((f) => `- ${f.name}: ${f.summary}`)
  .join("\n")}

Respond with ONLY a valid JSON object (no markdown fences, no commentary):

{
  "projectOverview": "2-3 sentences welcoming a new developer and explaining what this project does",
  "folderStructure": [
    { "title": "folder name", "content": "what lives here and why" }
  ],
  "architectureSummary": "brief recap connecting the layers to where a new dev would actually work",
  "featureWalkthroughs": [
    { "featureName": "exact feature name from the list above", "howItWorks": "plain-language walkthrough of one key feature, written for someone new" }
  ],
  "howToAddFeature": "step by step guidance for adding a brand new feature to this codebase, based on the existing pattern",
  "howToAddEndpoint": "step by step guidance for adding a new API endpoint, based on existing route/controller/service patterns",
  "developmentWorkflow": "suggested local dev workflow based on the detected tech stack",
  "codingStandards": ["observed convention 1", "observed convention 2"]
}

Rules:
- howToAddFeature and howToAddEndpoint must reference the ACTUAL folder structure and feature names provided, not generic advice
- featureWalkthroughs should cover 2-3 of the most significant features, not all of them
- codingStandards should be inferred from folder naming patterns (e.g. PascalCase classes, kebab-case files) visible in the structure provided
- Do not invent technologies or folders not listed above
`.trim();