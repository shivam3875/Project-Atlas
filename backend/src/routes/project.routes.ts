import { Router } from "express";
import {
  createProject,
  analyzeProject,
  generateDocs,
  getDocs,
  getFiles,
  getProjectAnalysis,
  getProjectGraph,
  getFileAnalysis,
  getDocumentation,
  getRepositoryDoc,
  getDocsStatus,
  getGenerationProgress,
  regenerateFile,
  getAffectedItems,
  getProjectDashboard,
  getDocumentationTree,
  getDocContent,
  getApiExplorer,
  getComponentExplorer,
  getAllProjects,
  searchProject,
  askQuestion,
  analyzeImpact,
  navigateEntity,
  linkRepository,
  getPRSummary,
  listPRSummaries,
  listSnapshots,
  compareSnapshots,
  detectArchitectureChanges,
  listArchitectureChanges,
  getFeatures,
  getDatabase,
  getArchitectureOverview,
} from "../controllers/project.controller";

const router = Router();


// ── No-param routes first ──────────────────────────────────────────────
router.get("/health", (req, res) => res.json({ status: "ok" }));////0------
router.get("/", getAllProjects); ////1-----
router.post("/", createProject); ////2-----

// ── Specific /:id routes ───────────────────────────────────────────────
router.get("/:id/files", getFiles);
router.get("/:id/architecture", getArchitectureOverview); /////5---
router.get("/:id/analysis", getProjectAnalysis);
router.get("/:id/analysis/file", getFileAnalysis);
router.get("/:id/graph", getProjectGraph); //11
router.get("/:id/dashboard", getProjectDashboard); //////4-----
router.get("/:id/progress", getGenerationProgress); 
router.get("/:id/api-explorer", getApiExplorer); /////9----
router.get("/:id/components", getComponentExplorer);
router.get("/:id/search", searchProject); ////13----
router.post("/:id/ask", askQuestion); ////6------
router.get("/:id/impact", analyzeImpact);////13----
router.get("/:id/navigate", navigateEntity);//12
router.get("/:id/prs", listPRSummaries);
router.get("/:id/snapshots", listSnapshots);///14---
router.get("/:id/architecture-changes", listArchitectureChanges);
router.get("/:id/features", getFeatures); //7----
router.get("/:id/database", getDatabase); ///10---------

// ── /:id/docs — specific before wildcard ──────────────────────────────
router.get("/:id/docs/status", getDocsStatus);
router.get("/:id/docs/repository", getRepositoryDoc);
router.get("/:id/docs/tree", getDocumentationTree);
router.get("/:id/docs/content", getDocContent); //8---
router.get("/:id/docs/:type", getDocumentation);
router.get("/:id/docs", getDocs);
router.get("/:id/prs/:prNumber", getPRSummary);
router.get("/:id/snapshots/diff", compareSnapshots);

// ── POST/mutation routes ───────────────────────────────────────────────
router.post("/:id/analyze", analyzeProject); ///3----
router.post("/:id/docs", generateDocs);
router.post("/:id/regenerate", regenerateFile);
router.post("/:id/link", linkRepository);
router.get("/:id/affected", getAffectedItems);
router.post("/:id/architecture-changes", detectArchitectureChanges);

export default router;