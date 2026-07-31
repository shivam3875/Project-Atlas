import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureDocumentationRepository } from "../FeatureDocumentationRepository";
import { DocumentationRepository } from "../../repositories/DocumentationRepository";
import Project from "../../models/Project";

export interface OnboardingMechanicalContext {
  projectName: string;
  technologies: string[];
  topLevelFolders: { name: string; fileCount: number }[];
  featureSummaries: { name: string; summary: string; overview: string }[];
  architectureOverview: string; // pulled from already-generated architecture doc
}

export class OnboardingContextBuilder {
  static async build(projectId: string): Promise<OnboardingMechanicalContext> {
    const project = await Project.findById(projectId);
    if (!project) throw new Error("Project not found");

    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) throw new Error("No knowledge model found");

    // Top-level folder breakdown — mechanical, from file paths
    const folderCounts = new Map<string, number>();
    for (const file of knowledge.files) {
      const topFolder = file.path.split("/")[0];
      folderCounts.set(topFolder, (folderCounts.get(topFolder) ?? 0) + 1);
    }
    const topLevelFolders = Array.from(folderCounts.entries()).map(
      ([name, fileCount]) => ({ name, fileCount })
    );

    // Technologies — same inference as repository-level docs
    const technologies = new Set<string>();
    for (const file of knowledge.files) {
      if (file.extension === "ts" || file.extension === "tsx") technologies.add("TypeScript");
      if (file.extension === "tsx" || file.extension === "jsx") technologies.add("React");
    }
    if (knowledge.collections.length > 0) technologies.add("MongoDB/Mongoose");
    if (knowledge.routes.length > 0) technologies.add("Express");

    // Pull already-generated Feature docs — no re-analysis, just reads
    const featureDocs = await FeatureDocumentationRepository.findByProject(projectId);
    const featureSummaries = featureDocs.map((f) => ({
      name: f.title,
      summary: f.summary,
      overview: f.overview,
    }));

    // Pull already-generated Architecture doc's system overview section
    const archDoc = await DocumentationRepository.findByReference(
      projectId,
      "repository",
      "repository:architecture"
    );
    const architectureOverview = archDoc?.markdown
      ? this.extractSection(archDoc.markdown, "System Overview")
      : "Architecture documentation not yet generated.";

    return {
      projectName: project.name,
      technologies: Array.from(technologies),
      topLevelFolders,
      featureSummaries,
      architectureOverview,
    };
  }

  private static extractSection(markdown: string, sectionTitle: string): string {
    const regex = new RegExp(`## ${sectionTitle}\\s*\\n([^#]+)`);
    const match = markdown.match(regex);
    return match ? match[1].trim() : "";
  }
}