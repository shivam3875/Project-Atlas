import { Router } from "express";
import { handleGitHubWebhook } from "../git/webhooks/GitWebhookController";
import { captureRawBody } from "../middleware/rawBody";

const router = Router();


router.post("/github", captureRawBody, handleGitHubWebhook);

export default router;