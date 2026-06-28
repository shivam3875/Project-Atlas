import { Worker, Job } from "bullmq";
import { redisConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues/queueFactory";
import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";
import { FunctionDocumentationGenerator } from "../generators/documentation/generators/FunctionDocumentationGenerator";
import { GenerationJobRepository } from "../repositories/GenerationJobRepository";
import type { FunctionDocJob } from "../types/jobs";
import { DocumentationRepository } from "../repositories/DocumentationRepository";
import { addFileDocJob } from "../queues/queues/file.queue";
import { deleteLocalClone } from "../services/repository/cleanupService";
import Project from "../models/Project";

const CONCURRENCY = 3; // max 3 simultaneous AI calls

const processFunctionDocJob = async (job: Job<FunctionDocJob>): Promise<void> => {
  const { projectId, filePath, functionName, parentClassName } = job.data;

  console.log(`[FunctionDocWorker] Processing: ${functionName} in ${filePath}`);

  // Step 1: load file analysis
  const fileAnalysis = await FileAnalysisRepository.findByFile(
    projectId,
    filePath
  );

  console.log(`[FunctionDocWorker] fileanalysisloaded: ${functionName} in ${filePath}`);

  if (!fileAnalysis) {
    console.log(`[FunctionDocWorker] analysis not exist: ${functionName} in ${filePath}`);
    throw new Error(`No analysis found for file: ${filePath}`);
  }

  

  // Step 2: find the specific function
  let fn = fileAnalysis.functions.find((f) => f.name === functionName);

  

  // Check class methods if not found as standalone function
  if (!fn && parentClassName) {
    const parentClass = fileAnalysis.classes.find(
      (c) => c.name === parentClassName
    );
    if (parentClass && parentClass.methods.includes(functionName)) {
      fn = {
        name: functionName,
        parameters: [],
        returnType: "unknown",
        isAsync: false,
        isExported: false,
      };
    }
  }

  

  if (!fn) {
    console.log(`[FunctionDocWorker] nhi mila fuction: ${functionName} in ${filePath}`);
    throw new Error(
      `Function "${functionName}" not found in ${filePath}`
    );
  }

  // Step 3: find parent class if specified
  const parentClass = parentClassName
    ? fileAnalysis.classes.find((c) => c.name === parentClassName)
    : undefined;


    console.log(`[FunctionDocWorker] kro gnerate: ${functionName} in ${filePath}`);

  // Step 4: generate doc
  const generator = new FunctionDocumentationGenerator(projectId);
  await generator.generateForFunction(filePath, fn, parentClass);

  console.log(`[FunctionDocWorker] kr diya generate: ${functionName} in ${filePath}`);

  //step 5: 
  await triggerFileDocIfReady(projectId, filePath);

  console.log(`[FunctionDocWorker] ✓ ${functionName}`);
};





    const triggerFileDocIfReady = async (
      projectId: string,
      completedFilePath: string
    ): Promise<void> => {
      console.log(`[Chain] Checking if file ready: ${completedFilePath}`);

      const fileAnalysis = await FileAnalysisRepository.findByFile(
        projectId, completedFilePath
      );

      if (!fileAnalysis) {
        console.log(`[Chain] No analysis found for: ${completedFilePath}`);
        return;
      }

      const allFunctionIds = [
        ...fileAnalysis.functions.map((f) => `${completedFilePath}::${f.name}`),
        ...fileAnalysis.classes.flatMap((cls) =>
          cls.methods.map((m) => `${completedFilePath}::${m}`)
        ),
      ];

      console.log(`[Chain] Total functions for file: ${allFunctionIds.length}`);
      console.log(`[Chain] Function IDs:`, allFunctionIds);

      let completedCount = 0;
      for (const referenceId of allFunctionIds) {
        const doc = await DocumentationRepository.findByReference(
          projectId, "function", referenceId
        );
        console.log(`[Chain] ${referenceId} → ${doc?.status ?? "NOT FOUND"}`);
        if (doc && doc.status === "COMPLETED") completedCount++;
      }

      console.log(`[Chain] Completed: ${completedCount}/${allFunctionIds.length}`);

      if (completedCount === allFunctionIds.length) {


          // Get ALL files in project — not just this subsystem
          const allFiles = await FileAnalysisRepository.findByProject(projectId);
          const ANALYZABLE_EXTENSIONS = ["ts", "tsx", "js", "jsx"];

          const allDocumentableFiles = allFiles.filter((f) => {
            const ext = f.filePath.split(".").pop() ?? "";
            return (
              ANALYZABLE_EXTENSIONS.includes(ext)
            );
          });

          // Count completed function docs across ALL files in project
          let totalFnCompleted = 0;
          let totalFnCount = 0;

          for (const file of allDocumentableFiles) {
            const fnIds = [
              ...file.functions.map((f) => `${file.filePath}::${f.name}`),
              ...file.classes.flatMap((cls) =>
                cls.methods.map((m) => `${file.filePath}::${m}`)
              ),
            ];
            totalFnCount += fnIds.length;

            for (const referenceId of fnIds) {
              const doc = await DocumentationRepository.findByReference(
                projectId, "function", referenceId
              );
              if (doc && doc.status === "COMPLETED") totalFnCompleted++;
            }
          }

          console.log(
            `[Chain] Project function progress: ${totalFnCompleted}/${totalFnCount}`
          );

          // ALL project functions done → delete clone once, then start file jobs
          if (totalFnCompleted === totalFnCount && totalFnCount > 0) {
            // Delete clone only once — check localPath exists first
            const project = await Project.findById(projectId);
            if (project?.localPath) {
              await deleteLocalClone(projectId);
              console.log(`[Chain] ✓ Clone deleted — starting file doc phase`);
            }
          }


        console.log(`[Chain] All done → enqueuing file job for ${completedFilePath}`);
        await addFileDocJob({ projectId, filePath: completedFilePath });

      }
    };







export const createFunctionDocWorker = (): Worker => {
  const worker = new Worker<FunctionDocJob>(
    QUEUE_NAMES.FUNCTION_DOC,
    processFunctionDocJob,
    {
      connection: redisConnection,
      concurrency: CONCURRENCY,
    }
  );

    worker.on("completed", async (job) => {
    const { projectId } = job.data;

    // Find the latest running job for this project and increment progress
    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.functions;
    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
        functions: {
        completed: current.completed + 1,
        total: current.total,
        failed: current.failed,
        },
    });
    });

    worker.on("failed", async (job, err) => {
    if (!job) return;
    const { projectId } = job.data;

    const genJob = await GenerationJobRepository.findLatestByProject(projectId);
    if (!genJob) return;

    const current = genJob.progress.functions;
    await GenerationJobRepository.updateProgress(genJob._id.toString(), {
        functions: {
        completed: current.completed,
        total: current.total,
        failed: current.failed + 1,
        },
    });
    });

  worker.on("error", (err) => {
    console.error("[FunctionDocWorker] Worker error:", err);
  });

  console.log(
    `[FunctionDocWorker] Started with concurrency: ${CONCURRENCY}`
  );

  return worker;
};














