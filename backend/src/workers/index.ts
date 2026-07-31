import { createFunctionDocWorker } from "./FunctionDocWorker";
import { createFileDocWorker } from "./FileDocWorker";
import { createSubsystemDocWorker } from "./SubsystemDocWorker";
import { createModuleDocWorker } from "./ModuleDocWorker";
import { createRepositoryDocWorker } from "./RepositoryDocWorker";
import { createIncrementalWorker } from "./IncrementalAnalysisWorker";
import { createPRAnalysisWorker } from "./PRAnalysisWorker";

export const startWorkers = () => {
  const workers = [
    createFunctionDocWorker(),
    createFileDocWorker(),
    createSubsystemDocWorker(),
    createModuleDocWorker(),
    createRepositoryDocWorker(),
    createIncrementalWorker(),
    createPRAnalysisWorker(),
  ];

  const shutdown = async () => {
    console.log("Shutting down workers...");
    await Promise.all(workers.map((w) => w.close()));
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);

  console.log(`[Workers] All ${workers.length} workers started`);
  return workers;
};