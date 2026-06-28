import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { connectDB } from "./utils/db";
import { startWorkers } from "./workers";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startWorkers(); // ADD THIS to start worker
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();