import express, { Application } from "express";
import cors from "cors";

const app: Application = express();

app.use(cors());
app.use(express.json());

import projectRoutes from "./routes/project.routes";

app.use("/project", projectRoutes);

export default app;