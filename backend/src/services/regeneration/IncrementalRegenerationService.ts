import path from "path";
import { DocumentationDependencyRepository } from "../../repositories/DocumentationDependencyRepository";
import { DocumentationRepository } from "../../repositories/DocumentationRepository";
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import { SubsystemRepository } from "../../repositories/SubsystemRepository";
import { ModuleDiscoveryService } from "../module/ModuleDiscoveryService";
import { addFunctionDocJob } from "../../queues/queues/function.queue";
import { addFileDocJob } from "../../queues/queues/file.queue";
import { addSubsystemDocJob } from "../../queues/queues/subsystem.queue";
import { addModuleDocJob } from "../../queues/queues/module.queue";
import { addRepositoryDocJob } from "../../queues/queues/repository.queue";

export interface RegenerationSummary {
  changedFile: string;
  affectedFunctions: string[];
  affectedFile: string;
  affectedSubsystem: string | null;
  affectedModule: string | null;
  repositoryQueued: boolean;
  jobsEnqueued: number;
}

export class IncrementalRegenerationService {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async regenerateForFile(filePath: string): Promise<RegenerationSummary> {
    console.log(`[IncrementalRegen] Starting for: ${filePath}`);

    let jobsEnqueued = 0;
    const affectedFunctions: string[] = [];

    // ── Step 1: mark stale + re-enqueue function docs ──────────────────
    const fileAnalysis = await FileAnalysisRepository.findByFile(
      this.projectId,
      filePath
    );

    if (fileAnalysis) {
      const allFunctions = [
        ...fileAnalysis.functions.map((f) => f.name),
        ...fileAnalysis.classes.flatMap((cls) => cls.methods),
      ];

      for (const fnName of allFunctions) {
        const referenceId = `${filePath}::${fnName}`;

        // Mark existing doc as stale
        await DocumentationRepository.updateStatus(
          this.projectId, "function", referenceId, "PENDING"
        );

        // Re-enqueue
        await addFunctionDocJob({
          projectId: this.projectId,
          filePath,
          functionName: fnName,
        });

        affectedFunctions.push(fnName);
        jobsEnqueued++;
      }
    }

    // ── Step 2: mark file doc stale ────────────────────────────────────
    // (will be re-enqueued automatically by FunctionDocWorker chain
    // once all functions complete — but mark stale now)
    await DocumentationRepository.updateStatus(
      this.projectId, "file", filePath, "PENDING"
    );

    console.log(
      `[IncrementalRegen] Marked file stale: ${path.basename(filePath)}`
    );

    // ── Step 3: find + mark subsystem stale ───────────────────────────
    const subsystems = await SubsystemRepository.findByProject(this.projectId);
    const parentSubsystem = subsystems.find((s) => s.files.includes(filePath));
    let affectedSubsystem: string | null = null;

    if (parentSubsystem) {
      affectedSubsystem = parentSubsystem.name;
      await DocumentationRepository.updateStatus(
        this.projectId, "module", parentSubsystem.name, "PENDING"
      );
      console.log(
        `[IncrementalRegen] Marked subsystem stale: ${parentSubsystem.displayName}`
      );
    }

    // ── Step 4: find + mark module stale ──────────────────────────────
    const discoveryService = new ModuleDiscoveryService(this.projectId);
    const moduleMap = await discoveryService.discoverFromSubsystems();
    let affectedModule: string | null = null;

    if (parentSubsystem) {
      for (const [moduleName, subsystemNames] of moduleMap.entries()) {
        if (subsystemNames.includes(parentSubsystem.name)) {
          affectedModule = moduleName;
          await DocumentationRepository.updateStatus(
            this.projectId, "module", `module:${moduleName}`, "PENDING"
          );
          console.log(
            `[IncrementalRegen] Marked module stale: ${moduleName}`
          );
          break;
        }
      }
    }

    // ── Step 5: mark all 4 repository docs stale ──────────────────────
    const repoDocTypes = ["readme", "architecture", "api", "developer-guide"];
    for (const docType of repoDocTypes) {
      await DocumentationRepository.updateStatus(
        this.projectId, "repository", `repository:${docType}`, "PENDING"
      );
    }
    console.log("[IncrementalRegen] Marked repository docs stale");

    // ── Step 6: update dependency tracking ────────────────────────────
    await this.updateDependencyTracking(filePath);

    console.log(
      `[IncrementalRegen] Done — ${jobsEnqueued} function jobs enqueued`
    );

    return {
      changedFile: filePath,
      affectedFunctions,
      affectedFile: filePath,
      affectedSubsystem,
      affectedModule,
      repositoryQueued: true,
      jobsEnqueued,
    };
  }

  // Track what each doc level depends on — used for future traversal
  private async updateDependencyTracking(filePath: string): Promise<void> {
    const fileAnalysis = await FileAnalysisRepository.findByFile(
      this.projectId,
      filePath
    );

    if (!fileAnalysis) return;

    const fnReferenceIds = [
      ...fileAnalysis.functions.map((f) => `${filePath}::${f.name}`),
      ...fileAnalysis.classes.flatMap((cls) =>
        cls.methods.map((m) => `${filePath}::${m}`)
      ),
    ];

    // file doc depends on its function docs
    await DocumentationDependencyRepository.save(
      this.projectId, "file", filePath, fnReferenceIds
    );

    // subsystem doc depends on this file doc
    const subsystems = await SubsystemRepository.findByProject(this.projectId);
    const parentSubsystem = subsystems.find((s) => s.files.includes(filePath));
    if (parentSubsystem) {
      await DocumentationDependencyRepository.save(
        this.projectId,
        "module",
        parentSubsystem.name,
        parentSubsystem.files
      );
    }
  }

  // Find everything that needs regenerating if a file changes
  // (read-only — just returns affected items, doesn't enqueue)
  async getAffectedItems(filePath: string): Promise<{
    functions: string[];
    file: string;
    subsystem: string | null;
    module: string | null;
  }> {
    const fileAnalysis = await FileAnalysisRepository.findByFile(
      this.projectId,
      filePath
    );

    const functions = fileAnalysis
      ? [
          ...fileAnalysis.functions.map((f) => f.name),
          ...fileAnalysis.classes.flatMap((cls) => cls.methods),
        ]
      : [];

    const subsystems = await SubsystemRepository.findByProject(this.projectId);
    const parentSubsystem =
      subsystems.find((s) => s.files.includes(filePath)) ?? null;

    const discoveryService = new ModuleDiscoveryService(this.projectId);
    const moduleMap = await discoveryService.discoverFromSubsystems();
    let parentModule: string | null = null;

    if (parentSubsystem) {
      for (const [moduleName, subsystemNames] of moduleMap.entries()) {
        if (subsystemNames.includes(parentSubsystem.name)) {
          parentModule = moduleName;
          break;
        }
      }
    }

    return {
      functions,
      file: filePath,
      subsystem: parentSubsystem?.name ?? null,
      module: parentModule,
    };
  }
}