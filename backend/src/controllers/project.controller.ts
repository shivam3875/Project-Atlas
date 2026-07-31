import { Request, Response } from "express";
import Project from "../models/Project";
import FileModel from "../models/File";
import GeneratedDoc from "../models/GeneratedDoc";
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

// GET /project/:id/files — NEW: powers the frontend file tree
export const getFiles = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const files = await FileModel.find({ projectId: id }).select("path extension size -_id");
    res.json(files);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch files" });
  }
};


import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";

// GET /project/:id/analysis
export const getProjectAnalysis = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;
    const analysis = await FileAnalysisRepository.findByProject(id);

    if (analysis.length === 0) {
      return res.status(404).json({ error: "No analysis found for this project. Run /analyze first." });
    }

    res.json(analysis);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch project analysis" });
  }
};


// GET /project/:id/docs
export const getDocs = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const doc = await GeneratedDoc.findOne({ projectId: id });

    if (!doc) {
      return res.status(404).json({ error: "No docs found for this project" });
    }

    res.json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch docs" });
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



//GET /project/:id/analysis/file?filePath=...
export const getFileAnalysis = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;
    const { filePath } = req.query as { filePath: string };

    if (!filePath) {
      return res.status(400).json({ error: "filePath query param is required" });
    }

    const analysis = await FileAnalysisRepository.findByFile(id, filePath);

    if (!analysis) {
      return res.status(404).json({ error: "No analysis found for this file" });
    }

    res.json(analysis);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch file analysis" });
  }
};




//GET /project/:id/docs/:type
// controller
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import type { DocumentationType } from "../types/documentation";

export const getDocumentation = async (req: Request<{ id: string; type: string }>, res: Response) => {
  try {
    const { id, type } = req.params;
    const docs = await DocumentationRepository.findByProject(
      id,
      type as DocumentationType
    );

    if (docs.length === 0) {
      return res.status(404).json({ error: "No documentation found. Run doc generation first." });
    }

    res.json(docs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch documentation" });
  }
};










//Update POST /project/:id/docs — use producer instead of direct generation inprovement in above code
import { FunctionDocProducer } from "../queues/producers/FunctionDocProducer";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";
import { FileDocProducer } from "../queues/producers/FileDocProducer";

export const generateDocs = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Create job record
    const job = await GenerationJobRepository.create(id);

    // Enqueue all independent file jobs — returns immediately
    const fileproducer = new FileDocProducer(id);
    await fileproducer.enqueueIndependentFiles();

    // Enqueue all function jobs — returns immediately
    const functionproducer = new FunctionDocProducer(id);
    const { filesProcessed, functionsEnqueued } =
      await functionproducer.enqueueAllProjectFunctions();

    await GenerationJobRepository.updateProgress(job._id.toString(), {
      functions: {
        completed: 0,
        total: functionsEnqueued,
        failed: 0,
      },
    });

    res.status(202).json({
      message: "Documentation generation queued",
      jobId: job._id,
      filesProcessed,
      functionsEnqueued,
      statusUrl: `/project/${id}/docs/status`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to queue documentation generation" });
  }
};










// GET /project/:id/docs/status — poll this
export const getDocsStatus = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const job = await GenerationJobRepository.findLatestByProject(id);

    if (!job) {
      return res.status(404).json({
        error: "No generation job found. Call POST /project/:id/docs first.",
      });
    }

    res.json({
      jobId: job._id,
      status: job.status,
      progress: job.progress,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      error: job.error,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch generation status" });
  }
};







// GET /project/:id/docs/repository
export const getRepositoryDoc = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const doc = await DocumentationRepository.findOne(id, "repository", id);

    if (!doc) {
      return res.status(404).json({
        error: "No repository documentation found. Run /docs first.",
      });
    }

    res.json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch repository documentation" });
  }
};


// GET /project/:id/docs/repository
export const getRepositoryDocs = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const docs = await DocumentationRepository.findByProject(id, "repository");

    if (docs.length === 0) {
      return res.status(404).json({
        error: "No repository docs found. Run POST /project/:id/docs first.",
      });
    }

    // Return as a map: { readme: "...", architecture: "...", ... }
    const result: Record<string, string> = {};
    docs.forEach((doc) => {
      const type = doc.referenceId.replace("repository:", "");
      result[type] = doc.markdown;
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch repository docs" });
  }
};





//GET /project/:id/progress
export const getGenerationProgress = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const job = await GenerationJobRepository.findLatestByProject(id);

    if (!job) {
      return res.status(404).json({ error: "No generation job found" });
    }

    const { functions, files, subsystems, modules, repository } = job.progress;
    const totalItems =
      functions.total + files.total + subsystems.total +
      modules.total + repository.total;
    const processedItems =
      functions.completed + files.completed + subsystems.completed +
      modules.completed + repository.completed;
    const failedItems =
      functions.failed + files.failed + subsystems.failed +
      modules.failed + repository.failed;

    res.json({
      jobId: job._id,
      status: job.status,
      totalItems,
      processedItems,
      failedItems,
      progress: job.progress,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      error: job.error,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch progress" });
  }
};










// POST /project/:id/regenerate?filePath=src/services/UserService.ts
import { IncrementalRegenerationService } from "../services/regeneration/IncrementalRegenerationService";

export const regenerateFile = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { filePath } = req.query as { filePath: string };

    if (!filePath) {
      return res.status(400).json({ error: "filePath query param is required" });
    }

    const service = new IncrementalRegenerationService(id);

    // Preview what will be affected (dry run)
    const affected = await service.getAffectedItems(filePath);

    // Trigger actual regeneration
    const summary = await service.regenerateForFile(filePath);

    res.json({
      message: "Incremental regeneration started",
      affected,
      summary,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Failed to start regeneration",
      details: (err as Error).message,
    });
  }
};




// GET /project/:id/affected?filePath=... (dry run — preview only)
export const getAffectedItems = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { filePath } = req.query as { filePath: string };

    if (!filePath) {
      return res.status(400).json({ error: "filePath is required" });
    }

    const service = new IncrementalRegenerationService(id);
    const affected = await service.getAffectedItems(filePath);

    res.json(affected);
  } catch (err) {
    res.status(500).json({ error: "Failed to get affected items" });
  }
};







//GET /project/:id/dashboard
// src/controllers/project.controller.ts
// import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";
// import { DocumentationRepository } from "../repositories/DocumentationRepository";
// import FileModel from "../models/File";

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






// Backend: GET /project/:id/docs/tree
// Returns the full hierarchy in one call — modules → files → functions:
import { SubsystemRepository } from "../repositories/SubsystemRepository";


export const getDocumentationTree = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const [allDocs, subsystems, fileAnalyses] = await Promise.all([
      DocumentationRepository.findByProject(id),
      SubsystemRepository.findByProject(id),
      FileAnalysisRepository.findByProject(id),
    ]);

    // Index docs by referenceId for fast lookup
    const docIndex = new Map(allDocs.map((d) => [d.referenceId, d]));

    // Build function index by filePath
    const functionsByFile = new Map<string, string[]>();
    for (const analysis of fileAnalyses) {
      const fns = [
        ...analysis.functions.map((f) => f.name),
        ...analysis.classes.flatMap((c) => c.methods),
      ];
      if (fns.length > 0) functionsByFile.set(analysis.filePath, fns);
    }

    // Build tree: subsystems → files → functions
    const tree = subsystems.map((subsystem) => ({
      id: subsystem.name,
      name: subsystem.displayName,
      type: "subsystem",
      hasDoc: docIndex.has(subsystem.name) &&
        docIndex.get(subsystem.name)?.status === "COMPLETED",
      children: subsystem.files.map((filePath) => {
        const fileName = filePath.split("/").pop() ?? filePath;
        const functions = functionsByFile.get(filePath) ?? [];
        const fileDoc = docIndex.get(filePath);

        return {
          id: filePath,
          name: fileName,
          type: "file",
          hasDoc: fileDoc?.status === "COMPLETED",
          children: functions.map((fnName) => {
            const referenceId = `${filePath}::${fnName}`;
            const fnDoc = docIndex.get(referenceId);
            return {
              id: referenceId,
              name: fnName,
              type: "function",
              hasDoc: fnDoc?.status === "COMPLETED",
              children: [],
            };
          }),
        };
      }),
    }));

    // Repository docs at the top level
    const repoDocs = ["readme", "architecture", "api", "developer-guide"].map(
      (docType) => {
        const referenceId = `repository:${docType}`;
        const doc = docIndex.get(referenceId);
        return {
          id: referenceId,
          name: docType
            .split("-")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" "),
          type: "repository",
          hasDoc: doc?.status === "COMPLETED",
          children: [],
        };
      }
    );

    res.json({ repository: repoDocs, subsystems: tree });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch documentation tree" });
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



import { DependencyEdgeRepository } from "../repositories/DependencyEdgeRepository";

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




//GET /project/:id/components
export const getComponentExplorer = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const [fileAnalyses, edges, allDocs] = await Promise.all([
      FileAnalysisRepository.findByProject(id),
      DependencyEdgeRepository.findByProject(id),
      DocumentationRepository.findByProject(id),
    ]);

    const docIndex = new Map(allDocs.map((d) => [d.referenceId, d]));

    const outgoingMap = new Map<string, string[]>();
    for (const edge of edges) {
      if (!outgoingMap.has(edge.source)) outgoingMap.set(edge.source, []);
      outgoingMap.get(edge.source)!.push(edge.target);
    }

    const incomingMap = new Map<string, string[]>();
    for (const edge of edges) {
      if (!incomingMap.has(edge.target)) incomingMap.set(edge.target, []);
      incomingMap.get(edge.target)!.push(edge.source);
    }

    const components: any[] = [];

    for (const analysis of fileAnalyses) {
      if (analysis.reactComponents.length === 0) continue;

      const fileDoc = docIndex.get(analysis.filePath);
      const outgoing = outgoingMap.get(analysis.filePath) ?? [];
      const incoming = incomingMap.get(analysis.filePath) ?? [];

      for (const component of analysis.reactComponents) {
        components.push({
          name: component.name,
          filePath: analysis.filePath,
          fileName: analysis.filePath.split("/").pop() ?? analysis.filePath,
          props: component.props,
          hooksUsed: component.hooksUsed,
          jsxElements: component.jsxElements,
          usedBy: incoming.map(
            (f) => f.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? f
          ),
          dependencies: outgoing.map(
            (f) => f.split("/").pop()?.replace(/\.(ts|tsx|js|jsx)$/, "") ?? f
          ),
          hasDoc: fileDoc?.status === "COMPLETED",
          type: inferComponentType(analysis.filePath, component.name),
        });
      }
    }

    // Group by type
    const grouped: Record<string, any[]> = {};
    for (const component of components) {
      const group = component.type;
      if (!grouped[group]) grouped[group] = [];
      grouped[group].push(component);
    }

    // Sort each group alphabetically
    for (const group of Object.keys(grouped)) {
      grouped[group].sort((a, b) => a.name.localeCompare(b.name));
    }

    res.json({
      total: components.length,
      groups: grouped,
      components,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch component explorer data" });
  }
};

const inferComponentType = (filePath: string, name: string): string => {
  const lower = filePath.toLowerCase();
  if (lower.includes("/pages/") || lower.includes("/page/")) return "Pages";
  if (lower.includes("/hooks/") || name.startsWith("use")) return "Hooks";
  if (lower.includes("/context/") || lower.includes("/contexts/")) return "Context";
  if (lower.includes("/layout/") || lower.includes("/layouts/")) return "Layouts";
  return "Components";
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





import { LinkedRepositoryRepository } from "../repositories/LinkedRepositoryRepository";
import crypto from "crypto";

export const linkRepository = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { repoUrl, provider, defaultBranch, installationId } = req.body;

    if (!repoUrl || !provider) {
      return res.status(400).json({ error: "repoUrl and provider are required" });
    }

    const repository = repoUrl
      .replace(/\.git$/, "")
      .split("/")
      .slice(-2)
      .join("/");

    const webhookSecret = crypto.randomBytes(32).toString("hex");

    const linked = await LinkedRepositoryRepository.save({
      projectId: new (require("mongoose").Types.ObjectId)(id),
      provider,
      repository,
      repoUrl,
      defaultBranch: defaultBranch ?? "main",
      webhookSecret,
      installationId,
    });

    res.json({
      message: "Repository linked",
      repository: linked.repository,
      webhookSecret,
      webhookUrl: `${process.env.BASE_URL}/git/github`,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to link repository" });
  }
};




import PRSummaryModel from "../models/PRSummary"

export const getPRSummary = async (
  req: Request<{ id: string; prNumber: string }>,
  res: Response
) => {
  try {
    const { id, prNumber } = req.params;
    const summary = await PRSummaryModel.findOne({
      projectId: id,
      prNumber: parseInt(prNumber),
    });

    if (!summary) {
      return res.status(404).json({
        error: "PR summary not found — webhook may still be processing",
      });
    }

    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch PR summary" });
  }
};

export const listPRSummaries = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const summaries = await PRSummaryModel.find({ projectId: id })
      .sort({ generatedAt: -1 })
      .limit(20);
    res.json(summaries);
  } catch (err) {
    res.status(500).json({ error: "Failed to list PR summaries" });
  }
};






import { SnapshotRepository } from "../versioning/SnapshotRepository";
import { SnapshotDiffService } from "../versioning/SnapshotDiffService";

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

export const compareSnapshots = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { from, to } = req.query as { from?: string; to?: string };

    // No commits specified → compare latest two automatically
    if (!from || !to) {
      const diff = await SnapshotDiffService.compareLatest(id);
      if (!diff) {
        return res.status(404).json({
          error: "Need at least 2 snapshots to compare. Generate docs more than once.",
        });
      }
      return res.json(diff);
    }

    const diff = await SnapshotDiffService.compare(id, from, to);
    res.json(diff);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to compare snapshots" });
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