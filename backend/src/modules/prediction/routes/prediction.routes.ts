
import { Router } from "express";

import { authenticate } from "../../../middleware/auth.middleware.js";

import { submitPrediction } from "../controllers/prediction.controller.js";
import { getLeaderboard } from "../controllers/leaderboard.controller.js";

const router = Router();

router.post(
  "/:id/predictions",
  authenticate,
  submitPrediction
);

router.get(
  "/:id/leaderboard",
  getLeaderboard
);

export default router;
