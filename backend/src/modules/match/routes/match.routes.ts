import { Router } from "express";

import { askMatch } from "../../ai/controllers/ask-match.controller.js";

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

router.post("/:id/ask", askMatch);

export default router;