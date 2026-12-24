import { Router } from "express";

import { authenticate } from "../../../middleware/auth.middleware.js";

import {
  getChatHistory,
  sendChatMessage,
} from "../controllers/chat.controller.js";

import { chatRateLimiter } from "../middleware/chat-rate-limit.middleware.js";

const router = Router();

router.get("/:id/chat", getChatHistory);

router.post(
  "/:id/chat",
  authenticate,
  chatRateLimiter,
  sendChatMessage
);

export default router;