import { Router } from "express";
import {
  createProject,
  analyzeProject,
  getProjectGraph,
  getProjectDashboard,
  getDocContent,
  getApiExplorer,
  getAllProjects,
  searchProject,
  askQuestion,
  analyzeImpact,
  navigateEntity,
  listSnapshots,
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
router.get("/:id/architecture", getArchitectureOverview); /////5---
router.get("/:id/graph", getProjectGraph); //11
router.get("/:id/dashboard", getProjectDashboard); //////4-----
router.get("/:id/api-explorer", getApiExplorer); /////9----
router.get("/:id/search", searchProject); ////13----
router.post("/:id/ask", askQuestion); ////6------
router.get("/:id/impact", analyzeImpact);////14----
router.get("/:id/navigate", navigateEntity);//12
router.get("/:id/snapshots", listSnapshots);///15---
router.get("/:id/architecture-changes", listArchitectureChanges);///17----
router.get("/:id/features", getFeatures); //7----
router.get("/:id/database", getDatabase); ///10---------

// ── /:id/docs — specific before wildcard ──────────────────────────────
router.get("/:id/docs/content", getDocContent); //8---

// ── POST/mutation routes ───────────────────────────────────────────────
router.post("/:id/analyze", analyzeProject); ///3----
router.post("/:id/architecture-changes", detectArchitectureChanges);//16-----

export default router;