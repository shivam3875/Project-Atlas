import express, { Application } from "express";
import cors from "cors";
import testRoutes from "./routes/test.routes";
import webhookRoutes from "./routes/webhook.routes";
import gitRoutes from "./routes/git.routes"

const app: Application = express();

// IMPORTANT: webhook route must be registered BEFORE express.json()
// because captureRawBody reads the raw stream
app.use("/webhook", webhookRoutes);
app.use("/git", gitRoutes);

app.use(cors());
app.use(express.json());

import projectRoutes from "./routes/project.routes";

app.use("/project", projectRoutes);
app.use("/test", testRoutes);

export default app;