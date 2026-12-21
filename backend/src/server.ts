
import dotenv from "dotenv";

dotenv.config();

import app from "./app";
import { connectDatabase } from "./config/database";

import { initializeDemoMatch } from "./modules/match/services/match.initializer.js";

import { bootstrapAdmin } from "./modules/admin/services/admin.bootstrap.js";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {

    await connectDatabase();
    await bootstrapAdmin();
    await initializeDemoMatch();

    app.listen(PORT, () => {
      console.log(
        `Krikbuzz backend running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
