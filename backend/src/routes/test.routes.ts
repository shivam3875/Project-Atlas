import { Router } from "express";
import { testFunctionDoc, testFileFunctionDocs, testModuleDiscovery, testFileDoc, testModuleDoc, testSubsystemDiscovery, testSubsystemDoc } from "../controllers/test.controller";

const router = Router();

router.post("/function-doc", testFunctionDoc);
router.post("/file-function-docs", testFileFunctionDocs);
router.post("/file-doc", testFileDoc);
router.post("/subsystem-discovery", testSubsystemDiscovery);
router.post("/subsystem-doc", testSubsystemDoc);
router.post("/module-discovery", testModuleDiscovery);
router.post("/module-doc", testModuleDoc);

export default router;