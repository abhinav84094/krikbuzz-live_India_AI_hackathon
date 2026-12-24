
import express from "express";
import cors from "cors";
import helmet from "helmet";

import healthRoutes from "./routes/health.routes";
import authRoutes from "./routes/auth.routes";
import { errorHandler } from "./middleware/error.middleware";

import matchRoutes from "./modules/match/routes/match.routes.js";

import predictionRoutes from "./modules/prediction/routes/prediction.routes.js";

import chatRoutes from "./modules/chat/routes/chat.routes.js";

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000"
}));

app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/matches", matchRoutes);

app.use("/api/matches", predictionRoutes);

app.use("/api/matches", chatRoutes);

app.use(errorHandler);

export default app;
