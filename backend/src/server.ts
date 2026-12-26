
import dotenv from "dotenv";

dotenv.config();

import app from "./app";

import { createServer } from "http";

import { initializeWebSocket } from "./modules/realtime/websocket.server.js";
import { connectDatabase } from "./config/database";

import { initializeDemoMatch } from "./modules/match/services/match.initializer.js";
import { startMatchLifecycleScheduler } from "./modules/match/services/match-lifecycle.scheduler.js";

import { bootstrapAdmin } from "./modules/admin/services/admin.bootstrap.js";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    // 1. Connect MongoDB
    await connectDatabase();

    // 2. Initialize admin account
    await bootstrapAdmin();

    // 3. Initialize demo match
    await initializeDemoMatch();

    // 4. Recover matches and start lifecycle scheduler
    await startMatchLifecycleScheduler();

    // 5. Create HTTP server
    const server = createServer(app);

    // 6. Initialize WebSocket
    initializeWebSocket(server);

    // 7. Start server
    server.listen(PORT, () => {
      console.log(`Krikbuzz backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
