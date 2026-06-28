import { Router } from "express";
import { handleGitHubWebhook } from "../controllers/webhook.controller";
import { captureRawBody } from "../middleware/rawBody";

const router = Router();

// captureRawBody must run BEFORE express.json() parses the body
// so we apply it per-route, not globally
router.post(
  "/github",
  captureRawBody,
  handleGitHubWebhook
);

export default router;