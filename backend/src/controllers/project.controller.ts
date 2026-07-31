import { Request, Response } from "express";
import Project from "../models/Project";
import FileModel from "../models/File";
import { createProject as createProjectPipeline } from "../services/project/createProject";


//GET /project — list all projects
export const getAllProjects = async (req: Request, res: Response) => {
  try {
    const projects = await Project.find()
      .sort({ createdAt: -1 })
      .select("name repoUrl status createdAt");
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch projects" });
  }
};



// POST /project — now does clone + scan + store in one call
export const createProject = async (req: Request, res: Response) => {
  try {
    const { repoUrl } = req.body;

    if (!repoUrl) {
      return res.status(400).json({ error: "repoUrl is required" });
    }

    const { projectId, fileCount } = await createProjectPipeline(repoUrl);
    const project = await Project.findById(projectId);

    res.status(201).json({ project, fileCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create project", details: (err as Error).message });
  }
};



// POST /project/:id/analyze — reserved for Step 8 (AST analysis)
import { runProjectAnalysis } from "../services/analysis/runProjectAnalysis";

export const analyzeProject = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;
    const summary = await runProjectAnalysis(id);
    res.json({ message: "Analysis complete", summary });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to analyze project", details: (err as Error).message });
  }
};


// GET /project/:id/graph
import { buildGraph } from "../services/graph/DependencyGraphBuilder";

export const getProjectGraph = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;
    const graph = await buildGraph(id);
    res.json(graph);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch dependency graph" });
  }
};


import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";

export const getProjectDashboard = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Run aggregations in parallel
    const [
      fileAnalyses,
      totalFiles,
      allDocs,
      latestJob,
    ] = await Promise.all([
      FileAnalysisRepository.findByProject(id),
      FileModel.countDocuments({ projectId: id }),
      DocumentationRepository.findByProject(id),
      GenerationJobRepository.findLatestByProject(id),
    ]);

    // Aggregate stats from AST analysis
    let totalFunctions = 0;
    let totalComponents = 0;
    let totalRoutes = 0;
    let totalClasses = 0;

    for (const analysis of fileAnalyses) {
      totalFunctions += analysis.functions.length;
      totalComponents += analysis.reactComponents.length;
      totalRoutes += analysis.routes.length;
      totalClasses += analysis.classes.length;
    }

    // Documentation coverage
    const functionDocs = allDocs.filter(
      (d) => d.type === "function" && d.status === "COMPLETED"
    ).length;
    const fileDocs = allDocs.filter(
      (d) => d.type === "file" && d.status === "COMPLETED"
    ).length;
    const totalDocs = allDocs.filter(
      (d) => d.status === "COMPLETED"
    ).length;

    // Coverage percentages
    const functionCoverage =
      totalFunctions > 0
        ? Math.round((functionDocs / totalFunctions) * 100)
        : 0;
    const fileCoverage =
      fileAnalyses.length > 0
        ? Math.round((fileDocs / fileAnalyses.length) * 100)
        : 0;

    res.json({
      project: {
        id: project._id,
        name: project.name,
        repoUrl: project.repoUrl,
        status: project.status,
        createdAt: project.createdAt,
      },
      stats: {
        totalFiles,
        analyzedFiles: fileAnalyses.length,
        totalFunctions,
        totalClasses,
        totalComponents,
        totalRoutes,
      },
      documentation: {
        totalDocs,
        functionDocs,
        fileDocs,
        functionCoverage,
        fileCoverage,
        generationStatus: latestJob?.status ?? "NOT_STARTED",
        lastGeneratedAt: latestJob?.completedAt ?? null,
      },
      lastAnalysisTime: project.createdAt,
      progress: latestJob?.progress ?? null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch dashboard" });
  }
};



// // GET /project/:id/docs/content?referenceId=...&type=...
// export const getDocContent = async (
//   req: Request<{ id: string }>,
//   res: Response
// ) => {
//   try {
//     const { id } = req.params;
//     const { referenceId, type } = req.query as {
//       referenceId: string;
//       type: string;
//     };

//     if (!referenceId || !type) {
//       return res.status(400).json({
//         error: "referenceId and type are required",
//       });
//     }

//     const doc = await DocumentationRepository.findByReference(
//       id,
//       type as any,
//       referenceId
//     );

//     if (!doc) {
//       return res.status(404).json({ error: "Documentation not found" });
//     }

//     res.json({
//       referenceId,
//       type,
//       markdown: doc.markdown,
//       status: doc.status,
//       generatedAt: doc.generatedAt,
//     });
//   } catch (err) {
//     res.status(500).json({ error: "Failed to fetch doc content" });
//   }
// };



import { ApiDocumentationRepository } from "../documentation/ApiDocumentationRepository";
import { DatabaseDocumentationRepository } from "../documentation/DatabaseDocumentationRepository";
import { OnboardingGuideRepository } from "../documentation/OnboardingGuideRepository";
import { FeatureDocumentationRepository } from "../documentation/FeatureDocumentationRepository";
import type {DatabaseDocumentation} from "../documentation/models/DatabaseDocumentation";
// GET /project/:id/docs/content?referenceId=...&type=...
export const getDocContent = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { referenceId, type } = req.query as {
      referenceId: string;
      type: string;
    };

    if (!referenceId || !type) {
      return res.status(400).json({
        error: "referenceId and type are required",
      });
    }

    if(referenceId=="repository:api"){
      // 1. Fetch all API documentations for the given project
      const allDocs = await ApiDocumentationRepository.findByProject(id);

      if (!allDocs || allDocs.length === 0) {
        return res.status(404).json({ error: "Documentation not found" });
      }

      // 2. Create the exact separator you requested:
      // 2 newlines -> 50 dashes -> 2 newlines
      // const separator = `\n\n${"-".repeat(50)}\n\n`;
      const separator = `\n\n────────────────────────────────────────────────────────────────────────\n\n`;

      // 3. Extract markdowns and join them using the separator
      const combinedMarkdown = allDocs
        .map((doc) => doc.markdown)
        .join(separator);

      // 4. Send the concatenated markdown in the response
      return res.json({
        markdown: combinedMarkdown,
      });
    }

    // if(referenceId=="repository:database"){
    //   // 1. Fetch all API documentations for the given project
    //   const allDocs = await DatabaseDocumentationRepository.findByProject(id);

    //   if (!allDocs || allDocs.length === 0) {
    //     return res.status(404).json({ error: "Documentation not found" });
    //   }

    //   // 2. Create the exact separator you requested:
    //   // 2 newlines -> 50 dashes -> 2 newlines
    //   // const separator = `\n\n${"-".repeat(50)}\n\n`;
    //   const separator = `\n\n────────────────────────────────────────────────────────────────────────\n\n`;

    //   // 3. Extract markdowns and join them using the separator
    //   const combinedMarkdown = allDocs
    //     .map((doc) => doc.markdown)
    //     .join(separator);

    //   // 4. Send the concatenated markdown in the response
    //   return res.json({
    //     markdown: combinedMarkdown,
    //   });
    // }

    // if(referenceId=="repository:database"){
    //   // 1. Fetch all API documentations for the given project
    //   const allDocs = await DatabaseDocumentationRepository.findByProject(id);

    //   if (!allDocs || allDocs.length === 0) {
    //     return res.status(404).json({ error: "Documentation not found" });
    //   }

    //   // 3. Extract markdowns and join them using the separator
    //   const combinedMarkdown = renderMarkdown(allDocs[0]);

    //   // 4. Send the concatenated markdown in the response
    //   return res.json({
    //     markdown: combinedMarkdown,
    //   });
    // }
    

    if(referenceId=="repository:database"){
      // 1. Fetch all API documentations for the given project
      const allDocs = await DatabaseDocumentationRepository.findByProject(id);

      if (!allDocs || allDocs.length === 0) {
        return res.status(404).json({ error: "Documentation not found" });
      }

      // 2. Create the exact separator you requested:
      // 2 newlines -> 50 dashes -> 2 newlines
      // const separator = `\n\n${"-".repeat(50)}\n\n`;
      // const separator = `\n\n────────────────────────────────────────────────────────────────────────\n\n`;
      const separator = `\n\n\n\n`;

      // 3. Extract markdowns and join them using the separator
      const combinedMarkdown = allDocs
        .map((doc) => renderMarkdown(doc))
        .join(separator);

      // 4. Send the concatenated markdown in the response
      return res.json({
        markdown: combinedMarkdown,
      });
    }



    if(referenceId=="repository:onboarding"){
      // 1. Fetch all API documentations for the given project
      const allDocs = await OnboardingGuideRepository.findByProject(id);

      if (!allDocs) {
        return res.status(404).json({ error: "Documentation not found" });
      }
      // 4. Send the concatenated markdown in the response
      return res.json({
        markdown: allDocs.markdown,
      });
    }

    if(type=="feature"){
      const allDocs = await FeatureDocumentationRepository.findByFeature(id,referenceId);

      if (!allDocs) {
        return res.status(404).json({ error: "Documentation not found" });
      }

      return res.json({
        title:allDocs.title,
        summary:allDocs.summary,
        overview:allDocs.overview,
        responsibilities:allDocs.responsibilities,
        internalFlow:allDocs.internalFlow,
        extensionGuide:allDocs.extensionGuide,
        markdown:allDocs.markdown,
      })
    }

    if(type=="api"){
      const allDocs = await ApiDocumentationRepository.findByRoute(id,referenceId);

      if (!allDocs) {
        return res.status(404).json({ error: "Documentation not found" });
      }

      return res.json({
      featureId: allDocs.featureId ?? undefined,
      method: allDocs.method,
      path: allDocs.path,
      controller: allDocs.controller,
      handlerName: allDocs.handlerName,
      middleware: allDocs.middleware,
      requestType: allDocs.requestType,
      responseType: allDocs.responseType,
      purpose: allDocs.purpose,
      authenticationRequired: allDocs.authenticationRequired,
      authenticationNotes: allDocs.authenticationNotes,
      validationNotes: allDocs.validationNotes,
      commonErrors: allDocs.commonErrors,
      businessRules: allDocs.businessRules,
      markdown: allDocs.markdown,
      generatedAt: allDocs.generatedAt,
    })
    }

    const doc = await DocumentationRepository.findByReference(
      id,
      type as any,
      referenceId
    );

    if (!doc) {
      return res.status(404).json({ error: "Documentation not found" });
    }

    res.json({
      referenceId,
      type,
      markdown: doc.markdown,
      status: doc.status,
      generatedAt: doc.generatedAt,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch doc content" });
  }
};

function renderMarkdown(doc: DatabaseDocumentation): string {
    return `
# ${doc.collectionName}

${doc.purpose}

## Fields
${doc.fields.length > 0
  ? doc.fields.map((f) => `- ${f.name}: ${f.type}`).join("\n")
  : "- Not detected"}

## Business Role
${doc.businessRole}

## Referenced By
- Repositories: ${doc.referencedByRepositories.join(", ") || "none"}
- Services: ${doc.referencedByServices.join(", ") || "none"}

## Common Operations
${doc.commonOperations.map((o) => `- ${o}`).join("\n")}

## Best Practices
${doc.bestPractices.map((p) => `- ${p}`).join("\n")}
`.trim();
  }

export const getApiExplorer = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const allDocs= await ApiDocumentationRepository.findByProject(id);

    if (!allDocs || allDocs.length===0) {
      return res.status(404).json({ error: "Routes not found" });
    }

    const routes = allDocs.map((doc) => ({
      routeId: doc.routeId,
      method: doc.method,
      path: doc.path,
      controller: doc.controller,
      handlerName: doc.handlerName,
      middleware: doc.middleware,
      purpose: doc.purpose,
      authenticationRequired: doc.authenticationRequired,
      featureId: doc.featureId,
    }));


    res.json(routes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch API explorer data" });
  }
};







// GET /project/:id/search?q=...
import { SearchRepository } from "../search/SearchRepository";

export const searchProject = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { q } = req.query as { q: string };

    if (!q) {
      return res.status(400).json({ error: "q query param is required" });
    }

    const results = await SearchRepository.search(id, q);

    res.json(
      results.map((r) => ({
        id: r.entityId,
        type: r.entityType,
        title: r.title,
        featureId: r.featureId,
        metadata: r.metadata,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Search failed" });
  }
};




// GET /project/:id/ask
import { RagService } from "../rag/RagService";

export const askQuestion = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "question is required" });
    }

    const ragService = new RagService();
    const result = await ragService.ask(id, question);

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to answer question" });
  }
};




// GET /project/:id/impact?entityId=src/services/UserService.ts
import { ImpactAnalysisEngine } from "../impact/ImpactAnalysisEngine";
import { ImpactSummaryService } from "../impact/ImpactSummaryService";

export const analyzeImpact = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { entityId, summarize } = req.query as {
      entityId: string;
      summarize?: string;
    };

    if (!entityId) {
      return res.status(400).json({ error: "entityId query param is required" });
    }

    const result = await ImpactAnalysisEngine.analyze(id, entityId);

    // if (summarize === "true") {
    //   const summaryService = new ImpactSummaryService();
    //   const withSummary = await summaryService.summarize(result);
    //   return res.json(withSummary);
    // }

    if (summarize === "true") {
      const summaryService = new ImpactSummaryService();
      const { impact, summary } = await summaryService.summarize(result);

      return res.json({
        ...impact,
        summary,
      });
    }

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Impact analysis failed" });
  }
};



// GET /project/:id/navigate
import { NavigationService } from "../navigation/NavigationService";

export const navigateEntity = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { entityId } = req.query as { entityId: string };

    if (!entityId) {
      return res.status(400).json({ error: "entityId query param is required" });
    }

    const service = await NavigationService.for(id);
    const result = await service.navigate(entityId);

    if (!result) {
      return res.status(404).json({ error: "Entity not found in knowledge graph" });
    }

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Navigation failed" });
  }
};


import { SnapshotRepository } from "../versioning/SnapshotRepository";

export const listSnapshots = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const snapshots = await SnapshotRepository.listByProject(req.params.id);
    res.json(snapshots);
  } catch (err) {
    res.status(500).json({ error: "Failed to list snapshots" });
  }
};

// src/controllers/project.controller.ts
import { ArchitectureChangeOrchestrator } from "../architecture/ArchitectureChangeOrchestrator";
import ArchitectureChangeModel from "../models/ArchitectureChange";

export const detectArchitectureChanges = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { from, to } = req.query as { from?: string; to?: string };

    const { changeset, summary } = await ArchitectureChangeOrchestrator
      .detectAndSummarize(id, from, to);

    res.json({ changeset, summary });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Architecture change detection failed",
      details: (err as Error).message,
    });
  }
};

export const listArchitectureChanges = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const changes = await ArchitectureChangeModel
      .find({ projectId: id })
      .sort({ toVersion: -1 })
      .limit(20);

    res.json(changes);
  } catch (err) {
    res.status(500).json({ error: "Failed to list architecture changes" });
  }
};

//GET /:id/features — list all features
import { FeatureGraphRepository } from "../models/FeatureGraphRepository";

export const getFeatures = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;

    const features = await FeatureGraphRepository.listFeatures(id);
      
    res.json(features);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch features" });
  }
};

//GET /:id/database — list all databases
export const getDatabase = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const allDocs= await DatabaseDocumentationRepository.findByProject(id);

    if (!allDocs || allDocs.length===0) {
      return res.status(404).json({ error: "Routes not found" });
    }

    const database = allDocs.map((doc) => ({
      collectionId: doc.collectionId,
      collectionName: doc.collectionName,
      purpose: doc.purpose,
      businessRole: doc.businessRole,
      fields: doc.fields,
      referencedByRepositories: doc.referencedByRepositories,
      referencedByServices: doc.referencedByServices,
      commonOperations: doc.commonOperations,
      bestPractices: doc.bestPractices,
      featureId: doc.featureId,
    }));


    res.json(database);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch API explorer data" });
  }
};


import { ArchitectureContextBuilder } from "../documentation/context/ArchitectureContextBuilder";

export const getArchitectureOverview = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    console.log("1--------------------------------------------");
    const context = await ArchitectureContextBuilder.build(id);
    console.log("2--------------------------------------------");
    console.log(context)
    res.json(context);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Failed to build architecture overview",
      details: (err as Error).message,
    });
  }
};