import { OnboardingContextBuilder } from "../context/OnboardingContextBuilder";
import { buildOnboardingPrompt } from "../prompts/OnboardingPromptBuilder";
import { createAIProvider } from "../../providers/ai/AIProviderFactory";
import { OnboardingGuideRepository } from "../OnboardingGuideRepository";
import type { AIProvider } from "../../providers/ai/AIProvider";
import type { OnboardingGuide } from "../models/OnboardingGuide";

interface AiOnboardingResponse {
  projectOverview: string;
  folderStructure: { title: string; content: string }[];
  architectureSummary: string;
  featureWalkthroughs: { featureName: string; howItWorks: string }[];
  howToAddFeature: string;
  howToAddEndpoint: string;
  developmentWorkflow: string;
  codingStandards: string[];
}

export class OnboardingGuideGenerator {
  private aiProvider: AIProvider;
  private projectId: string;

  constructor(projectId: string, aiProvider?: AIProvider) {
    this.projectId = projectId;
    this.aiProvider = aiProvider ?? createAIProvider();
  }

  async generate(): Promise<OnboardingGuide> {
    const context = await OnboardingContextBuilder.build(this.projectId);
    const prompt = buildOnboardingPrompt(context);
    const raw = await this.aiProvider.generate(prompt);
    const ai = this.parseResponse(raw);

    const guide: OnboardingGuide = {
      projectId: this.projectId,
      projectOverview: ai.projectOverview,
      folderStructure: ai.folderStructure,
      architectureSummary: ai.architectureSummary,
      featureWalkthroughs: ai.featureWalkthroughs,
      howToAddFeature: ai.howToAddFeature,
      howToAddEndpoint: ai.howToAddEndpoint,
      developmentWorkflow: ai.developmentWorkflow,
      codingStandards: ai.codingStandards,
      markdown: "",
      generatedAt: new Date(),
    };

    guide.markdown = this.renderMarkdown(guide);
    await OnboardingGuideRepository.save(guide);

    return guide;
  }

  private parseResponse(raw: string): AiOnboardingResponse {
    const cleaned = raw.replace(/```json\n?|```\n?/g, "").trim();
    return JSON.parse(cleaned);
  }

  private renderMarkdown(guide: OnboardingGuide): string {
    return `
# Developer Onboarding Guide

## Project Overview
${guide.projectOverview}

## Folder Structure
${guide.folderStructure.map((f) => `### ${f.title}\n${f.content}`).join("\n\n")}

## Architecture
${guide.architectureSummary}

## How Key Features Work
${guide.featureWalkthroughs.map((f) => `### ${f.featureName}\n${f.howItWorks}`).join("\n\n")}

## How to Add a New Feature
${guide.howToAddFeature}

## How to Add a New Endpoint
${guide.howToAddEndpoint}

## Development Workflow
${guide.developmentWorkflow}

## Coding Standards
${guide.codingStandards.map((s) => `- ${s}`).join("\n")}
`.trim();
  }
}