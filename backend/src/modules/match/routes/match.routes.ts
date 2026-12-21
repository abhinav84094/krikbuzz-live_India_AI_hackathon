import { Router } from "express";

import {
  getMatches,
  getMatchBalls,
  simulateMatch,
} from "../controllers/match.controller.js";

import {
  authenticate,
  requireAdmin,
} from "../../../middleware/auth.middleware.js";

const router = Router();

router.get("/", getMatches);

router.get("/:id/balls", getMatchBalls);

router.post(
  "/:id/simulate",
  authenticate,
  requireAdmin,
  simulateMatch
);

export default router;