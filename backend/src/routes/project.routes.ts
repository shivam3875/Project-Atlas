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
} from "../controllers/project.controller";

const router = Router();


// ── No-param routes first ──────────────────────────────────────────────
router.get("/health", (req, res) => res.json({ status: "ok" }));   //
router.get("/", getAllProjects); //---------
router.post("/", createProject); //--------- pppp

// ── Specific /:id routes ───────────────────────────────────────────────
router.get("/:id/files", getFiles);//------ get file to show in filetree ppp
router.get("/:id/analysis", getProjectAnalysis);//||pppppp
router.get("/:id/analysis/file", getFileAnalysis);//------
router.get("/:id/graph", getProjectGraph);//--------graph ppp
router.get("/:id/dashboard", getProjectDashboard); //---------
router.get("/:id/progress", getGenerationProgress); //----------
router.get("/:id/api-explorer", getApiExplorer);//-------
router.get("/:id/components", getComponentExplorer); //---------

// ── /:id/docs — specific before wildcard ──────────────────────────────
router.get("/:id/docs/status", getDocsStatus);
router.get("/:id/docs/repository", getRepositoryDoc);
router.get("/:id/docs/tree", getDocumentationTree);//-------
router.get("/:id/docs/content", getDocContent); //------
router.get("/:id/docs/:type", getDocumentation); // wildcard — must be last
router.get("/:id/docs", getDocs);

// ── POST/mutation routes ───────────────────────────────────────────────
router.post("/:id/analyze", analyzeProject);//||pppppp
router.post("/:id/docs", generateDocs);//---------
router.post("/:id/regenerate", regenerateFile);
router.get("/:id/affected", getAffectedItems);//

export default router;