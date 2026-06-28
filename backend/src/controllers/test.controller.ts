import { Request, Response } from "express";
import { FileAnalysisRepository } from "../repositories/FileAnalysisRepository";
import { FunctionDocumentationGenerator } from "../generators/documentation/generators/FunctionDocumentationGenerator";

export const testFunctionDoc = async (req: Request, res: Response) => {
  try {
    const { projectId, filePath, functionName } = req.body;

    if (!projectId || !filePath || !functionName) {
      return res.status(400).json({
        error: "projectId, filePath, and functionName are required",
      });
    }

    // Step 1: fetch file analysis
    const fileAnalysis = await FileAnalysisRepository.findByFile(
      projectId,
      filePath
    );

    if (!fileAnalysis) {
      return res.status(404).json({
        error: `No analysis found for file: ${filePath}`,
      });
    }

    // Step 2: find the specific function
    const fn = fileAnalysis.functions.find((f) => f.name === functionName);

    if (!fn) {
      return res.status(404).json({
        error: `Function "${functionName}" not found in ${filePath}`,
        availableFunctions: fileAnalysis.functions.map((f) => f.name),
      });
    }

    // Step 3: generate doc for this ONE function
    const start = Date.now();
    const generator = new FunctionDocumentationGenerator(projectId);
    const result = await generator.generateForFunction(filePath, fn);
    const latency = Date.now() - start;

    res.json({
      functionName: result.functionName,
      markdown: result.markdown,
      meta: {
        filePath,
        latencyMs: latency,
        parametersFound: fn.parameters,
        returnType: fn.returnType,
        isAsync: fn.isAsync,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Failed to generate function documentation",
      details: (err as Error).message,
    });
  }
};



// src/controllers/test.controller.ts — add this
import { generateFunctionDocsForFile } from
  "../generators/documentation/generators/FileFunctionDocsGenerator";

export const testFileFunctionDocs = async (req: Request, res: Response) => {
  try {
    const { projectId, filePath } = req.body;

    if (!projectId || !filePath) {
      return res.status(400).json({ error: "projectId and filePath required" });
    }

    const start = Date.now();
    const summary = await generateFunctionDocsForFile(projectId, filePath);
    const latency = Date.now() - start;

    res.json({ ...summary, latencyMs: latency });
  } catch (err) {
    res.status(500).json({
      error: "Failed to generate file function docs",
      details: (err as Error).message,
    });
  }
};



// src/controllers/test.controller.ts — add this
import { FileDocumentationGenerator } from
  "../generators/documentation/generators/FileDocumentationGenerator";

export const testFileDoc = async (req: Request, res: Response) => {
  try {
    const { projectId, filePath } = req.body;

    if (!projectId || !filePath) {
      return res.status(400).json({ error: "projectId and filePath required" });
    }

    const start = Date.now();
    const generator = new FileDocumentationGenerator(projectId);
    const result = await generator.generateForFile(filePath);
    const latency = Date.now() - start;

    res.json({
      filePath: result.filePath,
      markdown: result.markdown,
      latencyMs: latency,
    });
  } catch (err) {
    res.status(500).json({
      error: "Failed to generate file documentation",
      details: (err as Error).message,
    });
  }
};



// src/controllers/test.controller.ts
import { SubsystemRepository } from "../repositories/SubsystemRepository";
import { SubsystemDiscoveryService } from "../services/subsystem/SubsystemDiscoveryService";
import { SubsystemDocumentationGenerator } from "../generators/documentation/generators/SubsystemDocumentationGenerator";

export const testSubsystemDiscovery = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.body;
    const service = new SubsystemDiscoveryService(projectId);
    const subsystems = await service.discover();
    res.json(subsystems);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
};

export const testSubsystemDoc = async (req: Request, res: Response) => {
  try {
    const { projectId, subsystemName } = req.body;

    const subsystems = await SubsystemRepository.findByProject(projectId);
    const target = subsystems.find((s) => s.name === subsystemName);

    if (!target) {
      return res.status(404).json({
        error: `Subsystem "${subsystemName}" not found`,
        available: subsystems.map((s) => s.name),
      });
    }

    const generator = new SubsystemDocumentationGenerator(projectId);
    const result = await generator.generateForSubsystem(
      target.name,
      target.displayName,
      target.parentFolder,
      target.files
    );

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
};


// src/controllers/test.controller.ts
import { ModuleDocumentationGenerator } from
  "../generators/documentation/generators/ModuleDocumentationGenerator";
import { ModuleDiscoveryService } from "../services/module/ModuleDiscoveryService";

export const testModuleDiscovery = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.body;
    const service = new ModuleDiscoveryService(projectId);
    const moduleMap = await service.discoverFromSubsystems();
    const result: Record<string, string[]> = {};
    moduleMap.forEach((subsystems, moduleName) => {
      result[moduleName] = subsystems;
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
};

export const testModuleDoc = async (req: Request, res: Response) => {
  try {
    const { projectId, moduleName, subsystemNames } = req.body;
    const generator = new ModuleDocumentationGenerator(projectId);
    const result = await generator.generateForModule(moduleName, subsystemNames);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
};